"""Read-only platform monitoring endpoints. Retailer ownership APIs are unchanged."""
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.db import connection, transaction
from django.contrib.admin.models import LogEntry, CHANGE
from django.db.models import Q, F
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import ValidationError, NotFound, PermissionDenied
from rest_framework import serializers
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.views import APIView

from customers.models import Customer, CreditTransaction
from expenses.models import Expense
from products.models import Product
from retailers.models import Retailer
from sales.models import Sale
from .admin_views import IsPlatformAdministrator, record_admin_action
from .forecasting import build_forecast


def shop_filter(request):
    raw = request.query_params.get("retailer")
    if not raw:
        return None
    if not raw.isdecimal() or len(raw) > 12 or int(raw) < 1:
        raise ValidationError({"retailer": "Select a valid retailer."})
    return get_object_or_404(Retailer, pk=int(raw)).pk


def period(request):
    try:
        days = int(request.query_params.get("days", 30))
    except (ValueError, TypeError):
        raise ValidationError({"days": "Select a valid period."})
    if not 1 <= days <= 365:
        raise ValidationError({"days": "Use 1–365 days."})
    today = timezone.localdate()
    return today - timedelta(days=days - 1), today


class CommandPagination(PageNumberPagination):
    page_size = 25


class AdminRecordsView(APIView):
    permission_classes = [IsPlatformAdministrator]

    def get(self, request, section):
        shop = shop_filter(request)
        start, today = period(request)
        q = request.query_params.get("q", "").strip()[:200]
        state = request.query_params.get("status", "")
        shop_name = "retailer__shop_name"
        if section == "sales":
            rows = Sale.objects.filter(created_at__date__range=(start, today))
            fields = ["id", shop_name, "invoice_number", "created_at", "payment_method", "total_amount", "total_profit"]
            search = Q(retailer__shop_name__icontains=q) | Q(invoice_number__icontains=q)
            if state in ("cash", "digital", "credit"):
                rows = rows.filter(payment_method=state)
            order = ("-created_at", "-pk")
        elif section == "inventory":
            rows = Product.objects.filter(is_active=True)
            fields = ["id", shop_name, "name", "sku", "category", "stock_quantity", "warehouse_quantity", "minimum_stock", "expiry_date", "purchase_price", "selling_price"]
            search = Q(name__icontains=q) | Q(sku__icontains=q) | Q(category__icontains=q) | Q(retailer__shop_name__icontains=q)
            if state == "low":
                rows = rows.filter(stock_quantity__gt=0, stock_quantity__lte=F("minimum_stock"))
            elif state == "out":
                rows = rows.filter(stock_quantity=0)
            elif state == "expired":
                rows = rows.filter(expiry_date__lt=today)
            elif state == "expiring":
                rows = rows.filter(expiry_date__range=(today, today + timedelta(days=30)))
            order = ("name", "pk")
        elif section == "customers":
            rows = Customer.objects.all()
            fields = ["id", shop_name, "name", "outstanding_balance", "credit_limit", "is_active"]
            search = Q(name__icontains=q) | Q(retailer__shop_name__icontains=q)
            if state == "due":
                rows = rows.filter(outstanding_balance__gt=0)
            order = ("-outstanding_balance", "pk")
        elif section == "expenses":
            rows = Expense.objects.filter(expense_date__range=(start, today))
            fields = ["id", shop_name, "title", "category", "amount", "expense_date", "payment_method"]
            search = Q(title__icontains=q) | Q(category__icontains=q) | Q(retailer__shop_name__icontains=q)
            order = ("-expense_date", "-pk")
        elif section == "repayments":
            rows = CreditTransaction.objects.filter(transaction_type="repayment", created_at__date__range=(start, today))
            fields = ["id", "customer__retailer__shop_name", "customer__name", "amount", "balance_after", "created_at"]
            search = Q(customer__name__icontains=q) | Q(customer__retailer__shop_name__icontains=q)
            order = ("-created_at", "-pk")
        elif section == "activity":
            rows = LogEntry.objects.filter(action_time__date__range=(start, today))
            fields = ["id", "action_time", "user__username", "content_type__model", "object_repr", "action_flag", "change_message"]
            search = Q(object_repr__icontains=q) | Q(user__username__icontains=q)
            order = ("-action_time", "-pk")
        elif section == "users":
            rows = get_user_model().objects.all()
            fields = ["id", "username", "email", "is_active", "is_staff", "is_superuser", "date_joined", "last_login"]
            search = Q(username__icontains=q) | Q(email__icontains=q)
            if state == "active":
                rows = rows.filter(is_active=True)
            elif state == "inactive":
                rows = rows.filter(is_active=False)
            elif state == "admin":
                rows = rows.filter(is_superuser=True)
            order = ("-date_joined", "-pk")
        else:
            raise NotFound("Unknown report.")
        if shop:
            if section == "activity":
                pass  # Audit is global; a log target can belong to several shops.
            elif section == "users":
                rows = rows.filter(shops__pk=shop).distinct()
            elif section == "repayments":
                rows = rows.filter(customer__retailer_id=shop)
            else:
                rows = rows.filter(retailer_id=shop)
        if q:
            rows = rows.filter(search)
        paginator = CommandPagination()
        if section == "activity":
            records = paginator.paginate_queryset(rows.order_by(*order).select_related("user", "content_type"), request, view=self)
            entries = []
            for entry in records:
                try:
                    message = entry.get_change_message()
                except (KeyError, TypeError, ValueError, IndexError):
                    message = "Administrative change recorded."
                entries.append({
                    "id": entry.pk, "action_time": entry.action_time,
                    "user__username": entry.user.get_username(),
                    "content_type__model": entry.content_type.model if entry.content_type else "",
                    "object_repr": entry.object_repr, "action_flag": entry.action_flag,
                    "change_message": message,
                })
            return paginator.get_paginated_response(entries)
        page = paginator.paginate_queryset(rows.order_by(*order).values(*fields), request, view=self)
        return paginator.get_paginated_response(page)


class AdminForecastView(APIView):
    permission_classes = [IsPlatformAdministrator]

    def get(self, request):
        shop = shop_filter(request)
        if shop is None:
            raise ValidationError({"retailer": "Select a retailer to forecast."})
        return Response(build_forecast(get_object_or_404(Retailer, pk=shop)))


class AdminHealthView(APIView):
    permission_classes = [IsPlatformAdministrator]

    def get(self, request):
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            cursor.fetchone()
        return Response({"api": "available", "database": "available", "checked_at": timezone.now()})


class AccountStatusSerializer(serializers.Serializer):
    is_active = serializers.BooleanField()


class AdminAccountStatusView(APIView):
    permission_classes = [IsPlatformAdministrator]

    @transaction.atomic
    def patch(self, request, pk):
        serializer = AccountStatusSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        account = get_object_or_404(get_user_model().objects.select_for_update(), pk=pk)
        if account.pk == request.user.pk or account.is_superuser or account.is_staff:
            raise PermissionDenied("Protected administrator accounts cannot be changed here.")
        active = serializer.validated_data["is_active"]
        if account.is_active != active:
            account.is_active = active
            account.save(update_fields=["is_active"])
            record_admin_action(request.user, account, CHANGE, "Standard account " + ("activated." if active else "deactivated."))
        return Response({"id": account.pk, "is_active": account.is_active})


class AdminInvoiceView(APIView):
    permission_classes = [IsPlatformAdministrator]

    def get(self, request, pk):
        sale = get_object_or_404(Sale.objects.select_related("retailer"), pk=pk)
        return Response({
            "id": sale.pk,
            "invoice_number": sale.invoice_number,
            "shop_name": sale.retailer.shop_name,
            "created_at": sale.created_at,
            "payment_method": sale.payment_method,
            "total_amount": sale.total_amount,
            "total_profit": sale.total_profit,
            "items": list(sale.items.order_by("pk").values("id", "product__name", "quantity", "selling_price", "subtotal", "profit")),
        })
