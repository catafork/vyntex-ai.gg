
import logging

from django.core.exceptions import ValidationError as DjangoValidationError
from django.db.models import Sum

from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError
from rest_framework.throttling import AnonRateThrottle, UserRateThrottle

from retailers.models import Retailer
from customers.models import Customer
from intelligence.services import build_dashboard
from intelligence.forecasting import build_forecast

from .models import Sale
from .serializers import (
    SaleSerializer,
    CheckoutSerializer
)
from .services import create_sale
from .ai_service import (
    GeminiConfigError,
    GeminiServiceError,
    generate_business_insights,
)


logger = logging.getLogger(__name__)


class AIInsightsThrottle(UserRateThrottle):
    scope = "ai_insights"
    rate = "10/min"


class DemoAIInsightsThrottle(AnonRateThrottle):
    scope = "demo_ai_insights"
    rate = "10/min"


def _validate_ai_payload(data):
    question = data.get("question", "Analyze my business performance.")
    if (
        not isinstance(question, str)
        or not question.strip()
        or len(question) > 2000
    ):
        return None, None, Response(
            {"detail": "Invalid business question."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    history = data.get("history", [])
    if not isinstance(history, list) or len(history) > 12:
        return None, None, Response(
            {"detail": "Invalid conversation history."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    for message in history:
        if (
            not isinstance(message, dict)
            or message.get("role") not in ("user", "assistant")
            or not isinstance(message.get("text"), str)
            or len(message["text"]) > 12000
        ):
            return None, None, Response(
                {"detail": "Invalid conversation message."},
                status=status.HTTP_400_BAD_REQUEST,
            )

    return question, history, None


def _run_gemini_response(question, business_data, history):
    try:
        insights = generate_business_insights(
            question=question.strip(),
            business_data=business_data,
            history=history,
        )

        if not insights:
            raise GeminiServiceError("Empty AI response.", status_code=503)

        return Response(
            {
                "success": True,
                "provider": "Google Gemini",
                "assistant": "VYNTEX AI",
                "question": question,
                "business_data": business_data,
                "insights": insights,
            },
            status=status.HTTP_200_OK,
        )

    except GeminiConfigError:
        logger.error("VYNTEX AI request failed: GEMINI_API_KEY is not configured")
        return Response(
            {
                "success": False,
                "detail": "AI service is not configured. Please contact the administrator.",
            },
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    except GeminiServiceError as exc:
        logger.error("VYNTEX AI request failed (%s): %s", exc.status_code, exc)
        return Response(
            {
                "success": False,
                "detail": str(exc),
            },
            status=exc.status_code,
        )

    except Exception as exc:
        logger.error("VYNTEX AI request failed (%s)", type(exc).__name__)
        return Response(
            {
                "success": False,
                "detail": "AI service temporarily unavailable.",
            },
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )


class SaleViewSet(viewsets.ReadOnlyModelViewSet):

    serializer_class = SaleSerializer

    permission_classes = [IsAuthenticated]

    filter_backends = [
        filters.OrderingFilter,
    ]

    ordering_fields = [
        "created_at",
        "total_amount",
        "total_profit",
    ]

    ordering = ["-created_at"]

    def get_queryset(self):

        queryset = Sale.objects.filter(
            retailer__owner=self.request.user,
            retailer__is_active=True
        ).select_related(
            "retailer",
            "customer"
        ).prefetch_related(
            "items__product"
        )

        retailer_id = self.request.query_params.get(
            "retailer"
        )

        if retailer_id:

            if not retailer_id.isdecimal():
                raise ValidationError({
                    "retailer": "Invalid retailer ID."
                })

            queryset = queryset.filter(
                retailer_id=retailer_id
            )

        return queryset

    @action(
        detail=False,
        methods=["post"],
        serializer_class=CheckoutSerializer
    )
    def checkout(self, request):

        serializer = CheckoutSerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        data = serializer.validated_data

        retailer = Retailer.objects.filter(
            id=data["retailer_id"],
            owner=request.user,
            is_active=True
        ).first()

        if retailer is None:

            return Response(
                {"detail": "Retailer not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        try:

            sale = create_sale(
                retailer=retailer,
                items=data["items"],
                payment_method=data["payment_method"],
                customer_id=data.get("customer_id")
            )

        except DjangoValidationError as exc:

            raise ValidationError(exc.messages)

        return Response(
            {
                "message": "Sale completed successfully.",
                "sale": SaleSerializer(sale).data
            },
            status=status.HTTP_201_CREATED
        )

    # ==========================================
    # VYNTEX AI — GEMINI BUSINESS INTELLIGENCE
    # ==========================================

    @action(
        detail=False,
        methods=["post"],
        url_path="ai-insights",
        throttle_classes=[AIInsightsThrottle]
    )
    def ai_insights(self, request):

        question, history, error_response = _validate_ai_payload(request.data)
        if error_response is not None:
            return error_response

        sales = self.get_queryset()

        totals = sales.aggregate(
            revenue=Sum("total_amount"),
            profit=Sum("total_profit")
        )

        total_sales = sales.count()

        revenue = totals["revenue"] or 0
        profit = totals["profit"] or 0

        business_data = {
            "total_sales": total_sales,
            "total_revenue": str(revenue),
            "total_profit": str(profit),
            "profit_margin": (
                round(float(profit / revenue * 100), 2)
                if revenue else 0
            ),
            "average_transaction": (
                round(float(revenue / total_sales), 2)
                if total_sales else 0
            )
        }

        retailer_id = request.query_params.get("retailer")
        if retailer_id:
            retailer = Retailer.objects.filter(
                id=retailer_id,
                owner=request.user,
                is_active=True,
            ).first()
            if retailer is not None:
                dashboard = build_dashboard(retailer, days=30)
                forecast = build_forecast(retailer)
                udhaaro_customers = list(
                    Customer.objects.filter(
                        retailer=retailer,
                        is_active=True,
                        outstanding_balance__gt=0,
                    )
                    .order_by("-outstanding_balance")
                    .values("name", "outstanding_balance", "credit_limit")[:15]
                )
                business_data.update({
                    "shop_name": retailer.shop_name,
                    "currency": retailer.currency,
                    "analytics_30_days": {
                        "summary": dashboard["summary"],
                        "payment_breakdown": dashboard["charts"]["payment_breakdown"],
                        "expense_breakdown": dashboard["charts"]["expense_breakdown"],
                        "top_products": dashboard["charts"]["top_products"],
                        "inventory_breakdown": dashboard["charts"]["inventory_breakdown"],
                    },
                    "inventory_alerts": dashboard["alerts"],
                    "purchasing_recommendations": {
                        "model": forecast["model"],
                        "history_days": forecast["history_days"],
                        "data_quality": forecast["data_quality"],
                        "revenue_forecast": forecast["revenue_forecast"],
                        "recommendation_count": forecast["recommendation_count"],
                        "recommendations": forecast["recommendations"][:20],
                        "at_risk_products": [
                            item for item in forecast["product_forecasts"]
                            if item["risk_level"] in ("critical", "high", "medium")
                            or item["recommended_reorder_quantity"] > 0
                        ][:20],
                    },
                    "udhaaro": {
                        "total_outstanding_balance": str(
                            dashboard["summary"]["outstanding_credit"]
                        ),
                        "repayments_last_30_days": str(
                            dashboard["summary"]["credit_repayments"]
                        ),
                        "customers_with_balance": udhaaro_customers,
                    },
                })
        else:
            shops = Retailer.objects.filter(
                owner=request.user,
                is_active=True,
            )
            shop_summaries = []
            for shop in shops[:10]:
                dashboard = build_dashboard(shop, days=30)
                shop_summaries.append({
                    "shop_name": shop.shop_name,
                    "currency": shop.currency,
                    "revenue_30_days": str(dashboard["summary"]["revenue"]),
                    "net_profit_30_days": str(dashboard["summary"]["net_profit"]),
                    "low_stock_count": dashboard["summary"]["low_stock_count"],
                    "out_of_stock_count": dashboard["summary"]["out_of_stock_count"],
                    "outstanding_credit": str(dashboard["summary"]["outstanding_credit"]),
                })
            if shop_summaries:
                business_data["shops"] = shop_summaries

        return _run_gemini_response(question, business_data, history)

    @action(
        detail=False,
        methods=["post"],
        url_path="demo-ai-insights",
        permission_classes=[AllowAny],
        authentication_classes=[],
        throttle_classes=[DemoAIInsightsThrottle],
    )
    def demo_ai_insights(self, request):
        question, history, error_response = _validate_ai_payload(request.data)
        if error_response is not None:
            return error_response

        import json as _json

        raw_context = request.data.get("demo_data")
        demo_data = {"workspace": "demo_sample_data"}
        if isinstance(raw_context, dict):
            try:
                encoded = _json.dumps(raw_context, ensure_ascii=False)
            except (TypeError, ValueError):
                encoded = ""
            if 0 < len(encoded) <= 12000:
                demo_data = {"workspace": "demo_sample_data", **raw_context}

        return _run_gemini_response(question, demo_data, history)
