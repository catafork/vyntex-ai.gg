from django.conf import settings
from django.db import models


class Retailer(models.Model):
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="shops"
    )

    shop_name = models.CharField(max_length=200)
    owner_name = models.CharField(max_length=150)
    email = models.EmailField()
    phone = models.CharField(max_length=20)
    address = models.TextField()

    business_type = models.CharField(
        max_length=100,
        default="Grocery Store"
    )

    currency = models.CharField(
        max_length=10,
        default="NPR"
    )

    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.shop_name