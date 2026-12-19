from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.db.models import Sum, Count, F, Q, DecimalField, ExpressionWrapper
from django.db.models.functions import TruncDate
from django.utils import timezone

from retailers.models import Retailer
from products.models import Product
from sales.models import Sale, SaleItem
from customers.models import Customer, CreditTransaction
from expenses.models import Expense


ZERO = Decimal("0.00")


def build_admin_dashboard(days=30, retailer_id=None):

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

    if retailer_id is not None:
        retailers = retailers.filter(pk=retailer_id)
        products = products.filter(retailer_id=retailer_id)
        customers = customers.filter(retailer_id=retailer_id)
        sales = sales.filter(retailer_id=retailer_id)
        expenses = expenses.filter(retailer_id=retailer_id)
        repayments = repayments.filter(customer__retailer_id=retailer_id)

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

    previous_end = start - timedelta(days=1)
    previous_start = start - timedelta(days=days)
    prior_sales = Sale.objects.filter(created_at__date__range=(previous_start, previous_end))
    prior_expenses = Expense.objects.filter(expense_date__range=(previous_start, previous_end))
    if retailer_id is not None:
        prior_sales = prior_sales.filter(retailer_id=retailer_id)
        prior_expenses = prior_expenses.filter(retailer_id=retailer_id)
    prior = prior_sales.aggregate(revenue=Sum("total_amount"), profit=Sum("total_profit"), transactions=Count("id"))
    prior_cost = prior_expenses.aggregate(total=Sum("amount"))["total"] or ZERO
    prior_revenue = prior["revenue"] or ZERO
    prior_profit = prior["profit"] or ZERO
    inventory_value = products.aggregate(total=Sum(ExpressionWrapper(
        (F("stock_quantity") + F("warehouse_quantity")) * F("purchase_price"),
        output_field=DecimalField(max_digits=24, decimal_places=2)
    )))["total"] or ZERO

    prior_daily = {r["date"]: r["revenue"] for r in prior_sales.annotate(date=TruncDate("created_at")).order_by().values("date").annotate(revenue=Sum("total_amount"))}
    daily_repayments = {r["date"]: r["amount"] for r in repayments.annotate(date=TruncDate("created_at")).order_by().values("date").annotate(amount=Sum("amount"))}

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
            "previous_revenue": prior_daily.get(previous_start + timedelta(days=offset), ZERO),
            "gross_profit": day_profit,
            "expenses": day_expense,
            "net_profit": day_profit - day_expense,
            "transactions": sale.get("transactions", 0),
            "registrations": registration_map.get(date, 0),
            "repayments": daily_repayments.get(date, ZERO)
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

    top_products = list(SaleItem.objects.filter(sale__in=sales).order_by().values(
        "product_id", "product__name", "sale__retailer__shop_name"
    ).annotate(units=Sum("quantity"), revenue=Sum("subtotal"), gross_profit=Sum("profit"))
        .order_by("-revenue", "product_id")[:10])
    risk_rows = list(products.filter(
        Q(stock_quantity__lte=F("minimum_stock")) | Q(expiry_date__lte=today + timedelta(days=30))
    ).order_by("stock_quantity", "pk").values(
        "id", "name", "retailer__shop_name", "stock_quantity", "minimum_stock", "warehouse_quantity", "expiry_date"
    )[:12])

    return {
        "generated_at": timezone.now(),
        "comparison": {
            "start_date": previous_start.isoformat(),
            "end_date": previous_end.isoformat(),
            "retailer_sales": prior_revenue,
            "gross_profit": prior_profit,
            "net_profit": prior_profit - prior_cost,
            "total_expenses": prior_cost,
            "total_transactions": prior["transactions"],
        },
        "period": {
            "days": days,
            "retailer_id": retailer_id,
            "start_date": start.isoformat(),
            "end_date": today.isoformat()
        },

        "summary": {
            "total_users": (get_user_model().objects.filter(shops__pk=retailer_id).distinct().count() if retailer_id is not None else get_user_model().objects.count()),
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
            "inventory_value": inventory_value,
            "gross_margin": round(gross_profit / revenue * 100, 2) if revenue else None,
            "net_margin": round((gross_profit - total_expenses) / revenue * 100, 2) if revenue else None,
            "average_sale": round(revenue / sales.count(), 2) if sales.count() else ZERO,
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
            "shop_units": products.aggregate(total=Sum("stock_quantity"))["total"] or 0,
            "warehouse_units": products.aggregate(total=Sum("warehouse_quantity"))["total"] or 0,
            "expiring_products": products.filter(expiry_date__range=(today, today + timedelta(days=30))).count(),
            "expired_products": products.filter(
                expiry_date__lt=today
            ).count()
        },

        "charts": {
            "daily_trends": trends,
            "top_retailers": top_retailers,
            "top_products": top_products,
            "product_categories": categories,
            "payment_methods": payment_methods,
            "expense_categories": expense_categories
        },

        "risk_preview": risk_rows,
        "recent_sales": list(sales.order_by("-created_at", "-pk").values(
            "id", "retailer__shop_name", "invoice_number", "payment_method", "created_at", "total_amount"
        )[:8]),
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
