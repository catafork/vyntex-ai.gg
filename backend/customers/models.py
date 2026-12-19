from django.db import models
from django.core.validators import MinValueValidator
from decimal import Decimal
from retailers.models import Retailer


class Customer(models.Model):

    retailer = models.ForeignKey(
        Retailer,
        on_delete=models.PROTECT,
        related_name="customers"
    )

    name = models.CharField(max_length=150)
    phone = models.CharField(max_length=20, blank=True)
    address = models.TextField(blank=True)

    outstanding_balance = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        default=Decimal("0.00"),
        validators=[MinValueValidator(Decimal("0.00"))]
    )

    credit_limit = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        default=Decimal("5000.00"),
        validators=[MinValueValidator(Decimal("0.00"))]
    )

    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    @property
    def available_credit(self):
        limit = self.credit_limit or Decimal("0.00")
        balance = self.outstanding_balance or Decimal("0.00")

        return max(Decimal("0.00"), limit - balance)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class CreditTransaction(models.Model):

    TRANSACTION_TYPES = [
        ("credit", "Credit Purchase"),
        ("repayment", "Repayment"),
    ]

    customer = models.ForeignKey(
        Customer,
        on_delete=models.PROTECT,
        related_name="credit_transactions"
    )

    transaction_type = models.CharField(
        max_length=20,
        choices=TRANSACTION_TYPES
    )

    amount = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.01"))]
    )

    balance_after = models.DecimalField(
        max_digits=14,
        decimal_places=2
    )

    note = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.customer.name} - {self.amount}"