from rest_framework import serializers
from .models import Product
from retailers.models import Retailer


class ProductSerializer(serializers.ModelSerializer):

    profit_per_unit = serializers.DecimalField(
        max_digits=14,
        decimal_places=2,
        read_only=True
    )

    inventory_value = serializers.DecimalField(
        max_digits=24,
        decimal_places=2,
        read_only=True
    )

    stock_status = serializers.CharField(read_only=True)

    retailer = serializers.PrimaryKeyRelatedField(
        queryset=Retailer.objects.none()
    )

    class Meta:
        model = Product

        fields = [
            "id",
            "retailer",
            "name",
            "barcode",
            "sku",
            "category",
            "brand",
            "purchase_price",
            "selling_price",
            "stock_quantity",
            "warehouse_quantity",
            "minimum_stock",
            "supplier",
            "expiry_date",
            "is_active",
            "profit_per_unit",
            "inventory_value",
            "stock_status",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
        ]

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)

        request = self.context.get("request")

        if request and request.user.is_authenticated:
            self.fields["retailer"].queryset = (
                Retailer.objects.filter(
                    owner=request.user,
                    is_active=True
                )
            )

    def validate(self, attrs):
        if self.instance and "retailer" in attrs:
            if attrs["retailer"] != self.instance.retailer:
                raise serializers.ValidationError({
                    "retailer": "Product cannot be moved to another shop."
                })

        return attrs