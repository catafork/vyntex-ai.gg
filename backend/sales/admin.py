from django.contrib import admin
from .models import Sale, SaleItem


class SaleItemInline(admin.TabularInline):

    model = SaleItem
    extra = 0
    can_delete = False

    readonly_fields = (
        "product",
        "quantity",
        "purchase_price",
        "selling_price",
        "subtotal",
        "profit",
    )

    def has_add_permission(self, request, obj=None):
        return False


@admin.register(Sale)
class SaleAdmin(admin.ModelAdmin):

    list_display = (
        "invoice_number",
        "retailer",
        "payment_method",
        "total_amount",
        "total_profit",
        "created_at",
    )

    list_filter = (
        "retailer",
        "payment_method",
        "created_at",
    )

    search_fields = (
        "invoice_number",
        "retailer__shop_name",
    )

    readonly_fields = (
        "invoice_number",
        "retailer",
        "payment_method",
        "total_amount",
        "total_profit",
        "created_at",
    )

    inlines = [SaleItemInline]

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False