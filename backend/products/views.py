from rest_framework import viewsets, filters
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import ValidationError
from django.db import IntegrityError, transaction

from .models import Product
from .serializers import ProductSerializer


class ProductViewSet(viewsets.ModelViewSet):

    serializer_class = ProductSerializer
    permission_classes = [IsAuthenticated]

    filter_backends = [
        filters.SearchFilter,
        filters.OrderingFilter,
    ]

    search_fields = [
        "name",
        "barcode",
        "sku",
        "category",
        "brand",
        "supplier",
    ]

    ordering_fields = [
        "name",
        "selling_price",
        "purchase_price",
        "stock_quantity",
        "created_at",
        "expiry_date",
    ]

    ordering = ["name"]

    def get_queryset(self):

        queryset = Product.objects.filter(
            retailer__owner=self.request.user,
            retailer__is_active=True,
            is_active=True
        )

        retailer_id = self.request.query_params.get("retailer")
        category = self.request.query_params.get("category")

        if retailer_id:
            if not retailer_id.isdecimal():
                raise ValidationError({
                    "retailer": "Invalid retailer ID."
                })

            queryset = queryset.filter(retailer_id=retailer_id)

        if category:
            queryset = queryset.filter(category__iexact=category)

        return queryset

    def perform_create(self, serializer):
        try:
            with transaction.atomic():
                serializer.save()
        except IntegrityError:
            raise ValidationError(
                "Product could not be created. Check the SKU."
            )

    def perform_update(self, serializer):
        try:
            with transaction.atomic():
                serializer.save()
        except IntegrityError:
            raise ValidationError(
                "Product could not be updated. Check the SKU."
            )

    def perform_destroy(self, instance):
        instance.is_active = False
        instance.save(
            update_fields=["is_active", "updated_at"]
        )