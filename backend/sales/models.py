from django.db import models
from django.core.validators import MinValueValidator
from retailers.models import Retailer
from products.models import Product
from customers.models import Customer
from decimal import Decimal
import uuid


class Sale(models.Model):

    PAYMENT_METHODS = [
        ("cash", "Cash"),
        ("digital", "Digital Payment"),
        ("credit", "Udhaaro"),
    ]

    retailer = models.ForeignKey(
        Retailer,
        on_delete=models.PROTECT,
        related_name="sales"
    )

    customer = models.ForeignKey(
        Customer,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="sales"
    )

    invoice_number = models.UUIDField(
        default=uuid.uuid4,
        unique=True,
        editable=False
    )

    payment_method = models.CharField(
        max_length=20,
        choices=PAYMENT_METHODS,
        default="cash"
    )

    total_amount = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        default=Decimal("0.00")
    )

    total_profit = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        default=Decimal("0.00")
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return str(self.invoice_number)


class SaleItem(models.Model):

    sale = models.ForeignKey(
        Sale,
        on_delete=models.CASCADE,
        related_name="items"
    )

    product = models.ForeignKey(
        Product,
        on_delete=models.PROTECT
    )

    quantity = models.PositiveIntegerField(
        validators=[MinValueValidator(1)]
    )

    purchase_price = models.DecimalField(
        max_digits=12,
        decimal_places=2
    )

    selling_price = models.DecimalField(
        max_digits=12,
        decimal_places=2
    )

    subtotal = models.DecimalField(
        max_digits=14,
        decimal_places=2
    )

    profit = models.DecimalField(
        max_digits=14,
        decimal_places=2
    )

    def __str__(self):
        return f"{self.product.name} x {self.quantity}"