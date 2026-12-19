from decimal import Decimal
from datetime import timedelta

from django.db.models import Sum, F, Count, Q, DecimalField, ExpressionWrapper
from django.db.models.functions import TruncDate
from django.utils import timezone

from products.models import Product
from sales.models import Sale, SaleItem
from customers.models import Customer, CreditTransaction
from expenses.models import Expense


ZERO = Decimal("0.00")


def build_dashboard(retailer, days=30):

    today = timezone.localdate()
    start_date = today - timedelta(days=days - 1)

    sales = Sale.objects.filter(
        retailer=retailer,
        created_at__date__range=(start_date, today)
    )

    expenses = Expense.objects.filter(
        retailer=retailer,
        expense_date__range=(start_date, today)
    )

    products = Product.objects.filter(
        retailer=retailer,
        is_active=True
    )

    customers = Customer.objects.filter(
        retailer=retailer,
        is_active=True
    )

    sales_totals = sales.aggregate(
        revenue=Sum("total_amount"),
        gross_profit=Sum("total_profit"),
        transactions=Count("id")
    )

    revenue = sales_totals["revenue"] or ZERO
    gross_profit = sales_totals["gross_profit"] or ZERO

    total_expenses = expenses.aggregate(
        total=Sum("amount")
    )["total"] or ZERO

    net_profit = gross_profit - total_expenses

    profit_margin = (
        round(net_profit / revenue * 100, 2)
        if revenue > 0 else ZERO
    )

    inventory_expression = ExpressionWrapper(
        (
            F("stock_quantity") +
            F("warehouse_quantity")
        ) * F("purchase_price"),
        output_field=DecimalField(
            max_digits=24,
            decimal_places=2
        )
    )

    inventory_value = products.aggregate(
        total=Sum(inventory_expression)
    )["total"] or ZERO

    outstanding_credit = customers.aggregate(
        total=Sum("outstanding_balance")
    )["total"] or ZERO

    repayments = CreditTransaction.objects.filter(
        customer__retailer=retailer,
        transaction_type="repayment",
        created_at__date__range=(start_date, today)
    )

    total_repayments = repayments.aggregate(
        total=Sum("amount")
    )["total"] or ZERO

    daily_sales = sales.annotate(
        date=TruncDate("created_at")
    ).order_by().values("date").annotate(
        revenue=Sum("total_amount"),
        gross_profit=Sum("total_profit"),
        transactions=Count("id")
    ).order_by("date")

    daily_expenses = expenses.order_by().values(
        "expense_date"
    ).annotate(
        total=Sum("amount")
    ).order_by("expense_date")

    sales_map = {
        row["date"]: row
        for row in daily_sales
    }

    expense_map = {
        row["expense_date"]: row["total"]
        for row in daily_expenses
    }

    daily_trends = []

    for offset in range(days):

        date = start_date + timedelta(days=offset)

        sale = sales_map.get(date, {})

        day_revenue = sale.get("revenue", ZERO)
        day_profit = sale.get("gross_profit", ZERO)
        day_expenses = expense_map.get(date, ZERO)

        daily_trends.append({
            "date": date.isoformat(),
            "revenue": day_revenue,
            "gross_profit": day_profit,
            "expenses": day_expenses,
            "net_profit": day_profit - day_expenses,
            "transactions": sale.get("transactions", 0)
        })

    expense_breakdown = list(
        expenses.order_by().values("category")
        .annotate(total=Sum("amount"))
        .order_by("-total")
    )

    payment_breakdown = list(
        sales.order_by().values("payment_method")
        .annotate(
            total=Sum("total_amount"),
            transactions=Count("id")
        ).order_by("-total")
    )

    top_products = list(
        SaleItem.objects.filter(
            sale__in=sales
        ).order_by().values(
            "product_id",
            "product__name"
        ).annotate(
            units_sold=Sum("quantity"),
            revenue=Sum("subtotal"),
            profit=Sum("profit")
        ).order_by("-units_sold")[:10]
    )

    low_stock = products.filter(
        stock_quantity__lte=F("minimum_stock"),
        stock_quantity__gt=0
    )

    out_of_stock = products.filter(
        stock_quantity=0
    )

    expiring_products = products.filter(
        expiry_date__range=(
            today,
            today + timedelta(days=30)
        )
    )

    expired_products = products.filter(
        expiry_date__lt=today
    )

    inventory_breakdown = list(
        products.order_by().values("category")
        .annotate(
            products=Count("id"),
            units=Sum("stock_quantity"),
            value=Sum(inventory_expression)
        ).order_by("-value")
    )

    return {
        "retailer_id": retailer.id,
        "shop_name": retailer.shop_name,
        "currency": retailer.currency,

        "period": {
            "days": days,
            "start_date": start_date.isoformat(),
            "end_date": today.isoformat()
        },

        "summary": {
            "revenue": revenue,
            "gross_profit": gross_profit,
            "expenses": total_expenses,
            "net_profit": net_profit,
            "net_profit_margin": profit_margin,
            "transactions": sales_totals["transactions"],
            "inventory_value": inventory_value,
            "outstanding_credit": outstanding_credit,
            "credit_repayments": total_repayments,
            "total_products": products.count(),
            "total_customers": customers.count(),
            "low_stock_count": low_stock.count(),
            "out_of_stock_count": out_of_stock.count(),
            "expiring_count": expiring_products.count(),
            "expired_count": expired_products.count()
        },

        "charts": {
            "daily_trends": daily_trends,
            "expense_breakdown": expense_breakdown,
            "payment_breakdown": payment_breakdown,
            "inventory_breakdown": inventory_breakdown,
            "top_products": top_products
        },

        "alerts": {
            "low_stock": list(
                low_stock.order_by("stock_quantity").values(
                    "id", "name", "stock_quantity", "minimum_stock"
                )[:20]
            ),
            "out_of_stock": list(
                out_of_stock.values("id", "name")[:20]
            ),
            "expiring_products": list(
                expiring_products.order_by("expiry_date").values(
                    "id", "name", "expiry_date", "stock_quantity"
                )[:20]
            ),
            "expired_products": list(
                expired_products.order_by("expiry_date").values(
                    "id", "name", "expiry_date"
                )[:20]
            )
        }
    }
