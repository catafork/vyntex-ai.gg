from django.contrib import admin
from .models import Customer, CreditTransaction


@admin.register(Customer)
class CustomerAdmin(admin.ModelAdmin):

    list_display = (
        "name",
        "retailer",
        "phone",
        "outstanding_balance",
        "credit_limit",
        "available_credit",
        "is_active",
    )

    search_fields = (
        "name",
        "phone",
    )

    list_filter = (
        "retailer",
        "is_active",
    )

    readonly_fields = (
        "outstanding_balance",
        "available_credit",
        "created_at",
        "updated_at",
    )


@admin.register(CreditTransaction)
class CreditTransactionAdmin(admin.ModelAdmin):

    list_display = (
        "customer",
        "transaction_type",
        "amount",
        "balance_after",
        "created_at",
    )

    list_filter = (
        "transaction_type",
        "created_at",
    )

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False