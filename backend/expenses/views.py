from django.db.models import Sum
from django.utils.dateparse import parse_date

from rest_framework import viewsets, filters
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError

from .models import Expense
from .serializers import ExpenseSerializer

class ExpenseViewSet(viewsets.ModelViewSet):

    serializer_class = ExpenseSerializer
    permission_classes = [IsAuthenticated]

    filter_backends = [
        filters.SearchFilter,
        filters.OrderingFilter,
    ]

    search_fields = [
        "title",
        "category",
        "description",
    ]

    ordering_fields = [
        "amount",
        "expense_date",
        "created_at",
        "title",
    ]

    ordering = ["-expense_date", "-created_at"]

    def get_queryset(self):

        queryset = Expense.objects.filter(
            retailer__owner=self.request.user,
            retailer__is_active=True
        ).select_related("retailer")

        retailer_id = self.request.query_params.get("retailer")
        category = self.request.query_params.get("category")

        start = self.request.query_params.get("start_date")
        end = self.request.query_params.get("end_date")

        if retailer_id:
            if not retailer_id.isdecimal():
                raise ValidationError({
                    "retailer": "Invalid retailer ID."
                })

            queryset = queryset.filter(
                retailer_id=retailer_id
            )

        if category:
            queryset = queryset.filter(category=category)

        try:
            start_date = parse_date(start) if start else None
            end_date = parse_date(end) if end else None
        except ValueError:
            raise ValidationError("Invalid date.")

        if (start and not start_date) or (end and not end_date):
            raise ValidationError("Use YYYY-MM-DD date format.")

        if start_date and end_date and start_date > end_date:
            raise ValidationError("Start date must precede end date.")

        if start_date:
            queryset = queryset.filter(
                expense_date__gte=start_date
            )

        if end_date:
            queryset = queryset.filter(
                expense_date__lte=end_date
            )

        return queryset

    @action(detail=False, methods=["get"])
    def summary(self, request):

        queryset = self.filter_queryset(self.get_queryset())

        total = queryset.aggregate(
            total=Sum("amount")
        )["total"] or 0

        categories = list(
            queryset.order_by().values("category")
            .annotate(total=Sum("amount"))
            .order_by("-total")
        )

        daily_expenses = list(
            queryset.order_by().values("expense_date")
            .annotate(total=Sum("amount"))
            .order_by("expense_date")
        )

        return Response({
            "total_expenses": total,
            "expense_count": queryset.count(),
            "category_breakdown": categories,
            "daily_expenses": daily_expenses,
        })
