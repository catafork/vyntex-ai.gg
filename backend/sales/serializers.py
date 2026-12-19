from rest_framework import serializers

from .models import Sale, SaleItem


class SaleItemSerializer(serializers.ModelSerializer):

    product_name = serializers.CharField(
        source="product.name",
        read_only=True
    )

    class Meta:
        model = SaleItem

        fields = [
            "id",
            "product",
            "product_name",
            "quantity",
            "purchase_price",
            "selling_price",
            "subtotal",
            "profit",
        ]

        read_only_fields = fields


class SaleSerializer(serializers.ModelSerializer):

    items = SaleItemSerializer(
        many=True,
        read_only=True
    )

    customer_name = serializers.CharField(
        source="customer.name",
        read_only=True,
        default=None
    )

    class Meta:
        model = Sale

        fields = [
            "id",
            "retailer",
            "customer",
            "customer_name",
            "invoice_number",
            "payment_method",
            "total_amount",
            "total_profit",
            "created_at",
            "items",
        ]

        read_only_fields = fields


class CheckoutItemSerializer(serializers.Serializer):

    product_id = serializers.IntegerField(min_value=1)

    quantity = serializers.IntegerField(min_value=1)


class CheckoutSerializer(serializers.Serializer):

    retailer_id = serializers.IntegerField(min_value=1)

    customer_id = serializers.IntegerField(
        min_value=1,
        required=False,
        allow_null=True
    )

    payment_method = serializers.ChoiceField(
        choices=["cash", "digital", "credit"],
        default="cash"
    )

    items = CheckoutItemSerializer(
        many=True,
        allow_empty=False
    )

    def validate(self, attrs):

        if (
            attrs["payment_method"] == "credit"
            and not attrs.get("customer_id")
        ):
            raise serializers.ValidationError({
                "customer_id": "Select a customer for Udhaaro."
            })

        return attrs