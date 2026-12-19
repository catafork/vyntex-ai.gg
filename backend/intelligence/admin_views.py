from rest_framework.views import APIView
from rest_framework.permissions import BasePermission
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError

from .admin_analytics import build_admin_dashboard


class IsPlatformAdministrator(BasePermission):

    message = "Platform administrator access is required."

    def has_permission(self, request, view):

        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.is_active
            and request.user.is_superuser
        )


class AdminDashboardView(APIView):

    permission_classes = [IsPlatformAdministrator]

    def get(self, request):

        try:
            days = int(
                request.query_params.get("days", "30")
            )
        except ValueError:
            raise ValidationError({
                "days": "Enter a valid reporting period."
            })

        if not 1 <= days <= 365:
            raise ValidationError({
                "days": "Reporting period must be between 1 and 365 days."
            })

        dashboard = build_admin_dashboard(days=days)

        return Response(dashboard)


class AdminProfileView(APIView):

    permission_classes = [IsPlatformAdministrator]

    def get(self, request):

        return Response({
            "id": request.user.id,
            "username": request.user.username,
            "email": request.user.email,
            "role": "platform_administrator",
            "is_admin": True
        })


from rest_framework import generics, serializers, status
from retailers.models import Retailer
from retailers.serializers import RegisterSerializer
from django.db import IntegrityError


class AdminRetailerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Retailer
        fields = ["id", "shop_name", "owner_name", "email", "phone",
                  "address", "business_type", "is_active", "created_at"]


class AdminRetailersView(generics.ListCreateAPIView):
    permission_classes = [IsPlatformAdministrator]
    queryset = Retailer.objects.order_by("-created_at")
    serializer_class = AdminRetailerSerializer

    def create(self, request, *args, **kwargs):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            retailer = serializer.save()
        except IntegrityError:
            raise ValidationError("That account could not be created.")
        return Response(AdminRetailerSerializer(retailer).data, status=status.HTTP_201_CREATED)


class AdminRetailerStatusView(generics.UpdateAPIView):
    permission_classes = [IsPlatformAdministrator]
    queryset = Retailer.objects.all()
    http_method_names = ["patch", "options"]

    class StatusSerializer(serializers.ModelSerializer):
        class Meta:
            model = Retailer
            fields = ["is_active"]

    serializer_class = StatusSerializer
