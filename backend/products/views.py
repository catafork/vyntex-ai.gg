from rest_framework import viewsets, filters
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import ValidationError
from django.db import IntegrityError, transaction

from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework import serializers
from django.db.models import F
from django.utils import timezone

class StockTransferSerializer(serializers.Serializer):
    quantity = serializers.IntegerField(min_value=1)
    direction = serializers.ChoiceField(choices=["shop", "warehouse"])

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

    @action(detail=True, methods=["post"])
    @transaction.atomic
    def transfer(self, request, pk=None):
        product = self.get_object()
        serializer = StockTransferSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        count = serializer.validated_data["quantity"]
        direction = serializer.validated_data["direction"]
        source, dest = ("warehouse_quantity", "stock_quantity") if direction == "shop" else ("stock_quantity", "warehouse_quantity")
        updated = self.get_queryset().filter(pk=product.pk, **{source + "__gte": count}).update(**{
            source: F(source) - count, dest: F(dest) + count, "updated_at": timezone.now()
        })
        if not updated:
            raise ValidationError("Not enough stock at the source.")
        product.refresh_from_db()
        return Response(self.get_serializer(product).data)

    @action(detail=False, methods=["post"], url_path="import-csv")
    @transaction.atomic
    def import_csv(self, request):
        import csv
        import io

        content = request.data.get("csv")
        retailer = request.data.get("retailer")
        if not isinstance(content, str) or len(content) > 2_000_000:
            raise ValidationError("Choose a CSV file smaller than 2 MB.")
        reader = csv.DictReader(io.StringIO(content.lstrip("\ufeff")), strict=True)
        required = {"name", "sku", "category", "purchase_price", "selling_price"}
        if not reader.fieldnames or not required.issubset(reader.fieldnames):
            raise ValidationError("CSV needs name, sku, category, purchase_price and selling_price columns.")
        optional = {"barcode", "brand", "stock_quantity", "warehouse_quantity",
                    "minimum_stock", "supplier", "expiry_date"}
        count = 0
        try:
            for index, row in enumerate(reader, 2):
                if index > 2001:
                    raise ValidationError("Import a maximum of 2,000 products per file.")
                data = {k: row[k] for k in required | optional if k in row and row[k] not in ("", None)}
                data["retailer"] = retailer
                serializer = self.get_serializer(data=data)
                if not serializer.is_valid():
                    raise ValidationError({"row": index, "errors": serializer.errors})
                try:
                    serializer.save()
                except IntegrityError:
                    raise ValidationError({"row": index, "error": "Duplicate SKU or invalid product."})
                count += 1
        except csv.Error as exc:
            raise ValidationError("Invalid CSV: " + str(exc))
        if not count:
            raise ValidationError("No products found in the file.")
        return Response({"imported": count}, status=201)
