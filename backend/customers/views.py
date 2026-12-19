from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction

from rest_framework import viewsets, filters, status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError

from .models import Customer, CreditTransaction

from .serializers import (
    CustomerSerializer,
    CreditTransactionSerializer,
    RepaymentSerializer,
)

from .services import process_credit_transaction


class CustomerViewSet(viewsets.ModelViewSet):

    serializer_class = CustomerSerializer
    permission_classes = [IsAuthenticated]

    filter_backends = [
        filters.SearchFilter,
        filters.OrderingFilter,
    ]

    search_fields = [
        "name",
        "phone",
        "address",
    ]

    ordering_fields = [
        "name",
        "outstanding_balance",
        "credit_limit",
        "created_at",
    ]

    ordering = ["name"]

    def get_queryset(self):

        queryset = Customer.objects.filter(
            retailer__owner=self.request.user,
            retailer__is_active=True,
            is_active=True
        ).select_related("retailer")

        retailer_id = self.request.query_params.get("retailer")

        if retailer_id:

            if not retailer_id.isdecimal():
                raise ValidationError({
                    "retailer": "Invalid retailer ID."
                })

            queryset = queryset.filter(
                retailer_id=retailer_id
            )

        return queryset

    @transaction.atomic
    def perform_update(self, serializer):

        customer = Customer.objects.select_for_update().get(
            pk=serializer.instance.pk
        )

        serializer.instance = customer

        new_limit = serializer.validated_data.get(
            "credit_limit",
            customer.credit_limit
        )

        if new_limit < customer.outstanding_balance:
            raise ValidationError(
                "Credit limit cannot be below outstanding balance."
            )

        if (
            serializer.validated_data.get("is_active") is False
            and customer.outstanding_balance > 0
        ):
            raise ValidationError(
                "Settle outstanding balance before archiving."
            )

        serializer.save()

    @transaction.atomic
    def perform_destroy(self, instance):

        customer = Customer.objects.select_for_update().get(
            pk=instance.pk
        )

        if customer.outstanding_balance > 0:
            raise ValidationError(
                "Customer has an outstanding Udhaaro balance."
            )

        customer.is_active = False

        customer.save(
            update_fields=["is_active", "updated_at"]
        )

    @action(
        detail=True,
        methods=["post"],
        serializer_class=RepaymentSerializer
    )
    def repay(self, request, pk=None):

        customer = self.get_object()

        serializer = RepaymentSerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        try:

            credit_transaction = process_credit_transaction(
                retailer=customer.retailer,
                customer_id=customer.id,
                amount=serializer.validated_data["amount"],
                transaction_type="repayment",
                note=serializer.validated_data.get("note", "")
            )

        except DjangoValidationError as exc:

            raise ValidationError(exc.messages)

        customer.refresh_from_db()

        return Response(
            {
                "message": "Repayment recorded successfully.",
                "customer": CustomerSerializer(customer).data,
                "transaction": CreditTransactionSerializer(
                    credit_transaction
                ).data,
            },
            status=status.HTTP_201_CREATED
        )

    @action(detail=True, methods=["get"])
    def transactions(self, request, pk=None):

        customer = self.get_object()

        queryset = CreditTransaction.objects.filter(
            customer=customer
        ).select_related("customer").order_by(
            "-created_at"
        )

        page = self.paginate_queryset(queryset)

        if page is not None:

            serializer = CreditTransactionSerializer(
                page,
                many=True
            )

            return self.get_paginated_response(
                serializer.data
            )

        serializer = CreditTransactionSerializer(
            queryset,
            many=True
        )

        return Response(serializer.data)
