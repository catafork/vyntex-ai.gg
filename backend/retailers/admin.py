from django.contrib import admin
from .models import Retailer


@admin.register(Retailer)
class RetailerAdmin(admin.ModelAdmin):
    list_display = (
        "shop_name",
        "owner_name",
        "email",
        "phone",
        "business_type",
        "is_active",
    )

    search_fields = (
        "shop_name",
        "owner_name",
        "email",
    )

    list_filter = (
        "business_type",
        "is_active",
    )