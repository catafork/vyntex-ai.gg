from rest_framework import serializers
from retailers.models import Retailer
from .models import Customer, CreditTransaction


class CustomerSerializer(serializers.ModelSerializer):

    available_credit = serializers.DecimalField(
        max_digits=14,
        decimal_places=2,
        read_only=True
    )

    retailer = serializers.PrimaryKeyRelatedField(
        queryset=Retailer.objects.none()
    )

    class Meta:
        model = Customer

        fields = [
            "id",
            "retailer",
            "name",
            "phone",
            "address",
            "outstanding_balance",
            "credit_limit",
            "available_credit",
            "is_active",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "outstanding_balance",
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
                    "retailer": "Customer cannot be moved to another shop."
                })

        balance = (
            self.instance.outstanding_balance
            if self.instance else 0
        )

        limit = attrs.get(
            "credit_limit",
            self.instance.credit_limit
            if self.instance else 5000
        )

        if limit < balance:
            raise serializers.ValidationError({
                "credit_limit": "Credit limit cannot be below outstanding balance."
            })

        return attrs


class CreditTransactionSerializer(serializers.ModelSerializer):

    customer_name = serializers.CharField(
        source="customer.name",
        read_only=True
    )

    class Meta:
        model = CreditTransaction

        fields = [
            "id",
            "customer",
            "customer_name",
            "transaction_type",
            "amount",
            "balance_after",
            "note",
            "created_at",
        ]

        read_only_fields = fields


class RepaymentSerializer(serializers.Serializer):

    amount = serializers.DecimalField(
        max_digits=14,
        decimal_places=2
    )

    note = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=500
    )

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError(
                "Repayment amount must be greater than zero."
            )

        return value
