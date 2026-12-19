from django.db import models
from django.core.validators import MinValueValidator
from decimal import Decimal
from retailers.models import Retailer


class Product(models.Model):
    retailer = models.ForeignKey(
        Retailer,
        on_delete=models.CASCADE,
        related_name="products"
    )

    name = models.CharField(max_length=200)
    barcode = models.CharField(max_length=100, blank=True)
    sku = models.CharField(max_length=100)
    category = models.CharField(max_length=100)
    brand = models.CharField(max_length=100, blank=True)

    purchase_price = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.00"))]
    )

    selling_price = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.00"))]
    )

    stock_quantity = models.PositiveIntegerField(default=0)
    warehouse_quantity = models.PositiveIntegerField(default=0)
    minimum_stock = models.PositiveIntegerField(default=10)

    supplier = models.CharField(max_length=200, blank=True)

    expiry_date = models.DateField(
        null=True,
        blank=True
    )

    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    @property
    def profit_per_unit(self):
        if self.selling_price is None or self.purchase_price is None:
            return None

        return self.selling_price - self.purchase_price

    @property
    def inventory_value(self):
        if self.purchase_price is None:
            return None

        stock = self.stock_quantity or 0
        warehouse = self.warehouse_quantity or 0

        return (stock + warehouse) * self.purchase_price

    @property
    def stock_status(self):
        stock = self.stock_quantity or 0
        minimum = self.minimum_stock or 0

        if stock == 0:
            return "Out of Stock"

        if stock <= minimum:
            return "Low Stock"

        return "In Stock"

    class Meta:
        ordering = ["name"]

        constraints = [
            models.UniqueConstraint(
                fields=["retailer", "sku"],
                name="unique_retailer_product_sku"
            )
        ]

    def __str__(self):
        return self.name