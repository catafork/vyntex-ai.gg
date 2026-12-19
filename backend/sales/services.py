from django.db import transaction
from django.db.models import F
from django.core.exceptions import ValidationError
from decimal import Decimal
from django.utils import timezone

from products.models import Product
from customers.models import Customer
from customers.services import process_credit_transaction
from .models import Sale, SaleItem


@transaction.atomic
def create_sale(
    retailer,
    items,
    payment_method="cash",
    customer_id=None
):

    if not retailer.is_active:
        raise ValidationError("Retailer is inactive.")

    if not items:
        raise ValidationError("Sale cannot be empty.")

    if payment_method not in ("cash", "digital", "credit"):
        raise ValidationError("Invalid payment method.")

    customer = None

    if customer_id is not None:
        customer = Customer.objects.select_for_update().filter(
            id=customer_id,
            retailer=retailer,
            is_active=True
        ).first()

        if customer is None:
            raise ValidationError("Invalid customer.")

    if payment_method == "credit" and customer is None:
        raise ValidationError(
            "Select a customer for Udhaaro sales."
        )

    sale = Sale.objects.create(
        retailer=retailer,
        customer=customer,
        payment_method=payment_method
    )

    total_amount = Decimal("0.00")
    total_profit = Decimal("0.00")

    for item in items:

        quantity = item["quantity"]

        if type(quantity) is not int or quantity <= 0:
            raise ValidationError("Invalid quantity.")

        product = Product.objects.select_for_update().filter(
            id=item["product_id"],
            retailer=retailer,
            is_active=True
        ).first()

        if product is None:
            raise ValidationError("Invalid product.")

        if product.expiry_date and product.expiry_date < timezone.localdate():
            raise ValidationError(f"{product.name} has expired.")

        updated = Product.objects.filter(
            id=product.id,
            stock_quantity__gte=quantity
        ).update(
            stock_quantity=F("stock_quantity") - quantity
        )

        if updated != 1:
            raise ValidationError(
                f"Insufficient stock for {product.name}."
            )

        subtotal = product.selling_price * quantity

        profit = (
            product.selling_price - product.purchase_price
        ) * quantity

        SaleItem.objects.create(
            sale=sale,
            product=product,
            quantity=quantity,
            purchase_price=product.purchase_price,
            selling_price=product.selling_price,
            subtotal=subtotal,
            profit=profit
        )

        total_amount += subtotal
        total_profit += profit

    sale.total_amount = total_amount
    sale.total_profit = total_profit

    sale.full_clean()

    sale.save(
        update_fields=["total_amount", "total_profit"]
    )

    if payment_method == "credit":
        process_credit_transaction(
            retailer=retailer,
            customer_id=customer.id,
            amount=total_amount,
            transaction_type="credit",
            note=f"Invoice: {sale.invoice_number}"
        )

    return sale