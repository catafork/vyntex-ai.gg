from django.contrib import admin
from .models import Expense

@admin.register(Expense)
class ExpenseAdmin(admin.ModelAdmin):

    list_display = [
        "title",
        "retailer",
        "category",
        "amount",
        "payment_method",
        "expense_date",
    ]

    list_filter = [
        "retailer",
        "category",
        "payment_method",
        "expense_date",
    ]

    search_fields = [
        "title",
        "retailer__shop_name",
        "description",
    ]

    readonly_fields = [
        "created_at",
        "updated_at",
    ]

    date_hierarchy = "expense_date"

    ordering = [
        "-expense_date",
        "-created_at",
    ]
