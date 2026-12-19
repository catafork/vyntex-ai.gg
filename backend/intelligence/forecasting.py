from datetime import timedelta
from decimal import Decimal
from math import ceil

from django.db.models import Sum
from django.utils import timezone

from products.models import Product
from sales.models import Sale, SaleItem


def build_forecast(retailer):

    today = timezone.localdate()
    start = today - timedelta(days=29)
    recent_start = today - timedelta(days=6)

    products = Product.objects.filter(
        retailer=retailer,
        is_active=True
    )

    history = SaleItem.objects.filter(
        sale__retailer=retailer,
        sale__created_at__date__range=(start, today)
    )

    monthly = {
        row["product_id"]: row["units"]
        for row in history.order_by().values(
            "product_id"
        ).annotate(units=Sum("quantity"))
    }

    weekly = {
        row["product_id"]: row["units"]
        for row in history.filter(
            sale__created_at__date__gte=recent_start
        ).order_by().values(
            "product_id"
        ).annotate(units=Sum("quantity"))
    }

    first_sale = Sale.objects.filter(
        retailer=retailer
    ).order_by("created_at").first()

    history_days = 0

    if first_sale:
        history_days = min(
            30,
            (today - timezone.localtime(
                first_sale.created_at
            ).date()).days + 1
        )

    forecasts = []
    recommendations = []

    for product in products:

        units_30 = monthly.get(product.id, 0)
        units_7 = weekly.get(product.id, 0)

        average_30 = units_30 / 30
        average_7 = units_7 / 7

        daily_demand = (
            average_7 * 0.65 +
            average_30 * 0.35
        )

        predicted_7 = ceil(daily_demand * 7)
        predicted_30 = ceil(daily_demand * 30)

        stock = product.stock_quantity
        warehouse = product.warehouse_quantity
        total_stock = stock + warehouse

        days_remaining = (
            round(stock / daily_demand, 1)
            if daily_demand > 0 else None
        )

        target_stock = max(
            product.minimum_stock,
            ceil(daily_demand * 14 * 1.20)
        )

        reorder_quantity = max(
            0,
            target_stock - total_stock
        )

        risk = "normal"

        if stock == 0:
            risk = "critical"
        elif days_remaining is not None and days_remaining <= 3:
            risk = "high"
        elif stock <= product.minimum_stock:
            risk = "medium"

        forecasts.append({
            "product_id": product.id,
            "product_name": product.name,
            "category": product.category,
            "current_stock": stock,
            "warehouse_stock": warehouse,
            "units_sold_7_days": units_7,
            "units_sold_30_days": units_30,
            "average_daily_demand": round(daily_demand, 2),
            "predicted_demand_7_days": predicted_7,
            "predicted_demand_30_days": predicted_30,
            "estimated_days_until_stockout": days_remaining,
            "recommended_reorder_quantity": reorder_quantity,
            "estimated_reorder_cost": (
                product.purchase_price * reorder_quantity
            ),
            "risk_level": risk,
            "data_quality": (
                "limited" if history_days < 30
                else "baseline"
            )
        })

        if stock <= product.minimum_stock and warehouse > 0:

            recommendations.append({
                "type": "warehouse_transfer",
                "priority": "high",
                "product": product.name,
                "message": (
                    f"Consider transferring {product.name} "
                    "from warehouse to shop."
                )
            })

        if reorder_quantity > 0:

            recommendations.append({
                "type": "restock",
                "priority": risk,
                "product": product.name,
                "quantity": reorder_quantity,
                "message": (
                    f"Consider ordering {reorder_quantity} "
                    f"units of {product.name}."
                )
            })

        if (
            history_days >= 30
            and units_30 == 0
            and total_stock > 0
            and product.created_at.date() <= start
        ):

            recommendations.append({
                "type": "slow_moving_stock",
                "priority": "medium",
                "product": product.name,
                "message": (
                    f"{product.name} has no recorded sales "
                    "during the last 30 days. Review demand."
                )
            })

        if product.selling_price < product.purchase_price:

            recommendations.append({
                "type": "profitability",
                "priority": "high",
                "product": product.name,
                "message": (
                    f"{product.name} is selling below "
                    "its purchase cost. Review pricing."
                )
            })

        if product.expiry_date:

            remaining = (
                product.expiry_date - today
            ).days

            if remaining < 0:

                recommendations.append({
                    "type": "expired_product",
                    "priority": "critical",
                    "product": product.name,
                    "message": (
                        f"{product.name} is expired. "
                        "Remove it from sale."
                    )
                })

            elif remaining <= 30:

                recommendations.append({
                    "type": "expiry_warning",
                    "priority": "high",
                    "product": product.name,
                    "days_remaining": remaining,
                    "message": (
                        f"{product.name} expires in "
                        f"{remaining} days. Review stock."
                    )
                })

    sales = Sale.objects.filter(
        retailer=retailer,
        created_at__date__range=(start, today)
    )

    revenue_30 = sales.aggregate(
        total=Sum("total_amount")
    )["total"] or Decimal("0.00")

    revenue_7 = sales.filter(
        created_at__date__gte=recent_start
    ).aggregate(
        total=Sum("total_amount")
    )["total"] or Decimal("0.00")

    average_revenue = (
        revenue_7 / Decimal("7") * Decimal("0.65")
        + revenue_30 / Decimal("30") * Decimal("0.35")
    )

    priority_order = {
        "critical": 0,
        "high": 1,
        "medium": 2,
        "normal": 3
    }

    recommendations.sort(
        key=lambda item: priority_order.get(
            item["priority"], 4
        )
    )

    forecasts.sort(
        key=lambda item: priority_order.get(
            item["risk_level"], 4
        )
    )

    return {
        "retailer_id": retailer.id,
        "shop_name": retailer.shop_name,
        "currency": retailer.currency,
        "forecast_date": today.isoformat(),
        "model": "Weighted Moving Average",
        "history_days": history_days,
        "data_quality": (
            "limited" if history_days < 30
            else "baseline"
        ),
        "revenue_forecast": {
            "next_7_days": round(average_revenue * 7, 2),
            "next_30_days": round(average_revenue * 30, 2)
        },
        "product_forecasts": forecasts,
        "recommendations": recommendations,
        "recommendation_count": len(recommendations)
    }
