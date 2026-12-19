from rest_framework import serializers
from retailers.models import Retailer
from .models import Expense


class ExpenseSerializer(serializers.ModelSerializer):

    retailer = serializers.PrimaryKeyRelatedField(
        queryset=Retailer.objects.none()
    )

    category_name = serializers.CharField(
        source="get_category_display",
        read_only=True
    )

    payment_method_name = serializers.CharField(
        source="get_payment_method_display",
        read_only=True
    )

    class Meta:
        model = Expense

        fields = [
            "id",
            "retailer",
            "title",
            "category",
            "category_name",
            "amount",
            "payment_method",
            "payment_method_name",
            "description",
            "expense_date",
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
                    "retailer": "Expense cannot be moved to another shop."
                })

        return attrs
