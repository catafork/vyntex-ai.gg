from django.contrib import admin
from .models import Product


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):

    list_display = (
        "name",
        "retailer",
        "category",
        "purchase_price",
        "selling_price",
        "stock_quantity",
        "warehouse_quantity",
        "stock_status",
        "profit_per_unit",
        "expiry_date",
    )

    search_fields = (
        "name",
        "barcode",
        "sku",
        "brand",
        "supplier",
    )

    list_filter = (
        "retailer",
        "category",
        "is_active",
    )

    readonly_fields = (
        "created_at",
        "updated_at",
        "profit_per_unit",
        "inventory_value",
        "stock_status",
    )