
import logging

from django.core.exceptions import ValidationError as DjangoValidationError
from django.db.models import Sum

from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError
from rest_framework.throttling import UserRateThrottle

from retailers.models import Retailer

from .models import Sale
from .serializers import (
    SaleSerializer,
    CheckoutSerializer
)
from .services import create_sale
from .ai_service import generate_business_insights


logger = logging.getLogger(__name__)


class AIInsightsThrottle(UserRateThrottle):
    scope = "ai_insights"
    rate = "10/min"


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

        question = request.data.get(
            "question",
            "Analyze my business performance."
        )

        if (
            not isinstance(question, str)
            or not question.strip()
            or len(question) > 2000
        ):
            return Response(
                {"detail": "Invalid business question."},
                status=status.HTTP_400_BAD_REQUEST
            )

        history = request.data.get("history", [])

        if not isinstance(history, list) or len(history) > 12:
            return Response(
                {"detail": "Invalid conversation history."},
                status=status.HTTP_400_BAD_REQUEST
            )

        for message in history:
            if (
                not isinstance(message, dict)
                or message.get("role") not in ("user", "assistant")
                or not isinstance(message.get("text"), str)
                or len(message["text"]) > 12000
            ):
                return Response(
                    {"detail": "Invalid conversation message."},
                    status=status.HTTP_400_BAD_REQUEST
                )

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

        try:

            insights = generate_business_insights(
                question=question.strip(),
                business_data=business_data, history=history
            )

            if not insights:
                raise RuntimeError("Empty AI response.")

            return Response(
                {
                    "success": True,
                    "provider": "Google Gemini",
                    "assistant": "VYNTEX AI",
                    "question": question,
                    "business_data": business_data,
                    "insights": insights
                },
                status=status.HTTP_200_OK
            )

        except Exception:

            logger.exception("VYNTEX AI request failed")

            return Response(
                {
                    "success": False,
                    "detail": (
                        "AI service temporarily unavailable."
                    )
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )
