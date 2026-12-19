from decimal import Decimal
from django.db import models
from django.core.validators import MinValueValidator
from django.utils import timezone
from retailers.models import Retailer


class Expense(models.Model):

    CATEGORY_CHOICES = [
        ("rent", "Shop Rent"),
        ("electricity", "Electricity"),
        ("salary", "Employee Salary"),
        ("transport", "Transportation"),
        ("maintenance", "Maintenance"),
        ("internet", "Internet"),
        ("marketing", "Marketing"),
        ("packaging", "Packaging"),
        ("tax", "Tax"),
        ("other", "Other"),
    ]

    PAYMENT_CHOICES = [
        ("cash", "Cash"),
        ("digital", "Digital Payment"),
        ("bank", "Bank Transfer"),
    ]

    retailer = models.ForeignKey(
        Retailer,
        on_delete=models.PROTECT,
        related_name="expenses"
    )

    title = models.CharField(max_length=200)

    category = models.CharField(
        max_length=30,
        choices=CATEGORY_CHOICES,
        default="other"
    )

    amount = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.01"))]
    )

    payment_method = models.CharField(
        max_length=20,
        choices=PAYMENT_CHOICES,
        default="cash"
    )

    description = models.TextField(blank=True)

    expense_date = models.DateField(
        default=timezone.localdate
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-expense_date", "-created_at"]

    def __str__(self):
        return self.title
