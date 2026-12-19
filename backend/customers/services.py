from decimal import Decimal, InvalidOperation
from django.db import transaction
from django.core.exceptions import ValidationError

from .models import Customer, CreditTransaction


@transaction.atomic
def process_credit_transaction(
    retailer,
    customer_id,
    amount,
    transaction_type,
    note=""
):

    try:
        amount = Decimal(str(amount))

        if not amount.is_finite():
            raise ValueError

        if amount != amount.quantize(Decimal("0.01")):
            raise ValueError

    except (InvalidOperation, ValueError, TypeError):
        raise ValidationError("Invalid transaction amount.")

    if amount <= 0:
        raise ValidationError("Amount must be positive.")

    if not retailer.is_active:
        raise ValidationError("Retailer is inactive.")

    customer = Customer.objects.select_for_update().get(
        id=customer_id,
        retailer=retailer,
        is_active=True
    )

    if transaction_type == "credit":

        if amount > customer.available_credit:
            raise ValidationError("Credit limit exceeded.")

        customer.outstanding_balance += amount

    elif transaction_type == "repayment":

        if amount > customer.outstanding_balance:
            raise ValidationError(
                "Repayment exceeds outstanding balance."
            )

        customer.outstanding_balance -= amount

    else:
        raise ValidationError("Invalid transaction type.")

    customer.full_clean()

    customer.save(
        update_fields=["outstanding_balance", "updated_at"]
    )

    record = CreditTransaction(
        customer=customer,
        transaction_type=transaction_type,
        amount=amount,
        balance_after=customer.outstanding_balance,
        note=note
    )

    record.full_clean()
    record.save()

    return record