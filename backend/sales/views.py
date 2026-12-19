from django.core.exceptions import ValidationError as DjangoValidationError

from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError

from retailers.models import Retailer

from .models import Sale
from .serializers import (
    SaleSerializer,
    CheckoutSerializer
)
from .services import create_sale


class SaleViewSet(viewsets.ReadOnlyModelViewSet):

    serializer_class = SaleSerializer

    permission_classes = [IsAuthenticated]

    filter_backends = [
        filters.OrderingFilter,
    ]

    ordering_fields = [
        "created_at",
        "total_amount",
        "total_profit",
    ]

    ordering = ["-created_at"]

    def get_queryset(self):

        queryset = Sale.objects.filter(
            retailer__owner=self.request.user,
            retailer__is_active=True
        ).select_related(
            "retailer",
            "customer"
        ).prefetch_related(
            "items__product"
        )

        retailer_id = self.request.query_params.get(
            "retailer"
        )

        if retailer_id:

            if not retailer_id.isdecimal():
                raise ValidationError({
                    "retailer": "Invalid retailer ID."
                })

            queryset = queryset.filter(
                retailer_id=retailer_id
            )

        return queryset

    @action(
        detail=False,
        methods=["post"],
        serializer_class=CheckoutSerializer
    )
    def checkout(self, request):

        serializer = CheckoutSerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        data = serializer.validated_data

        retailer = Retailer.objects.filter(
            id=data["retailer_id"],
            owner=request.user,
            is_active=True
        ).first()

        if retailer is None:

            return Response(
                {"detail": "Retailer not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        try:

            sale = create_sale(
                retailer=retailer,
                items=data["items"],
                payment_method=data["payment_method"],
                customer_id=data.get("customer_id")
            )

        except DjangoValidationError as exc:

            raise ValidationError(exc.messages)

        return Response(
            {
                "message": "Sale completed successfully.",
                "sale": SaleSerializer(sale).data
            },
            status=status.HTTP_201_CREATED
        )