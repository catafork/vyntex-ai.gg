from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.db.models import Sum, Count, F
from django.db.models.functions import TruncDate
from django.utils import timezone

from retailers.models import Retailer
from products.models import Product
from sales.models import Sale
from customers.models import Customer, CreditTransaction
from expenses.models import Expense


ZERO = Decimal("0.00")


def build_admin_dashboard(days=30):

    today = timezone.localdate()
    start = today - timedelta(days=days - 1)

    retailers = Retailer.objects.all()
    products = Product.objects.filter(is_active=True)
    customers = Customer.objects.all()

    sales = Sale.objects.filter(
        created_at__date__range=(start, today)
    )

    expenses = Expense.objects.filter(
        expense_date__range=(start, today)
    )

    repayments = CreditTransaction.objects.filter(
        transaction_type="repayment",
        created_at__date__range=(start, today)
    )

    revenue = sales.aggregate(
        total=Sum("total_amount")
    )["total"] or ZERO

    gross_profit = sales.aggregate(
        total=Sum("total_profit")
    )["total"] or ZERO

    total_expenses = expenses.aggregate(
        total=Sum("amount")
    )["total"] or ZERO

    outstanding_credit = customers.aggregate(
        total=Sum("outstanding_balance")
    )["total"] or ZERO

    total_repayments = repayments.aggregate(
        total=Sum("amount")
    )["total"] or ZERO

    daily_sales = sales.annotate(
        date=TruncDate("created_at")
    ).order_by().values("date").annotate(
        revenue=Sum("total_amount"),
        profit=Sum("total_profit"),
        transactions=Count("id")
    ).order_by("date")

    daily_expenses = expenses.order_by().values(
        "expense_date"
    ).annotate(
        total=Sum("amount")
    )

    registrations = retailers.filter(
        created_at__date__range=(start, today)
    ).annotate(
        date=TruncDate("created_at")
    ).order_by().values("date").annotate(
        count=Count("id")
    )

    sales_map = {
        row["date"]: row for row in daily_sales
    }

    expense_map = {
        row["expense_date"]: row["total"]
        for row in daily_expenses
    }

    registration_map = {
        row["date"]: row["count"]
        for row in registrations
    }

    trends = []

    for offset in range(days):

        date = start + timedelta(days=offset)
        sale = sales_map.get(date, {})

        day_profit = sale.get("profit", ZERO)
        day_expense = expense_map.get(date, ZERO)

        trends.append({
            "date": date.isoformat(),
            "revenue": sale.get("revenue", ZERO),
            "gross_profit": day_profit,
            "expenses": day_expense,
            "net_profit": day_profit - day_expense,
            "transactions": sale.get("transactions", 0),
            "registrations": registration_map.get(date, 0)
        })

    top_retailers = list(
        sales.order_by().values(
            "retailer_id",
            "retailer__shop_name"
        ).annotate(
            revenue=Sum("total_amount"),
            profit=Sum("total_profit"),
            transactions=Count("id")
        ).order_by("-revenue")[:10]
    )

    categories = list(
        products.order_by().values("category")
        .annotate(
            product_count=Count("id"),
            stock=Sum("stock_quantity")
        ).order_by("-product_count")
    )

    payment_methods = list(
        sales.order_by().values("payment_method")
        .annotate(
            amount=Sum("total_amount"),
            transactions=Count("id")
        ).order_by("-amount")
    )

    expense_categories = list(
        expenses.order_by().values("category")
        .annotate(amount=Sum("amount"))
        .order_by("-amount")
    )

    return {
        "period": {
            "days": days,
            "start_date": start.isoformat(),
            "end_date": today.isoformat()
        },

        "summary": {
            "total_users": get_user_model().objects.count(),
            "total_retailers": retailers.count(),
            "active_retailers": retailers.filter(
                is_active=True
            ).count(),
            "inactive_retailers": retailers.filter(
                is_active=False
            ).count(),
            "new_retailers": retailers.filter(
                created_at__date__range=(start, today)
            ).count(),
            "total_products": products.count(),
            "total_customers": customers.count(),
            "total_transactions": sales.count(),
            "retailer_sales": revenue,
            "gross_profit": gross_profit,
            "total_expenses": total_expenses,
            "net_profit": gross_profit - total_expenses,
            "outstanding_credit": outstanding_credit,
            "total_repayments": total_repayments,
            "low_stock_products": products.filter(
                stock_quantity__lte=F("minimum_stock"),
                stock_quantity__gt=0
            ).count(),
            "out_of_stock_products": products.filter(
                stock_quantity=0
            ).count(),
            "expired_products": products.filter(
                expiry_date__lt=today
            ).count()
        },

        "charts": {
            "daily_trends": trends,
            "top_retailers": top_retailers,
            "product_categories": categories,
            "payment_methods": payment_methods,
            "expense_categories": expense_categories
        },

        "recent_retailers": list(
            retailers.order_by("-created_at").values(
                "id",
                "shop_name",
                "business_type",
                "is_active",
                "created_at"
            )[:10]
        )
    }
