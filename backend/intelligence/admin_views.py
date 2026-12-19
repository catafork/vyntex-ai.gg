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

        from .command_views import shop_filter
        dashboard = build_admin_dashboard(days=days, retailer_id=shop_filter(request))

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
from django.db import IntegrityError, transaction
from django.contrib.admin.models import LogEntry, ADDITION, CHANGE
from django.contrib.contenttypes.models import ContentType


def record_admin_action(actor, obj, flag, message):
    # Store only a safe description of the mutation, never credentials or field values.
    LogEntry.objects.create(
        user=actor,
        content_type=ContentType.objects.get_for_model(obj),
        object_id=str(obj.pk),
        object_repr=str(obj)[:200],
        action_flag=flag,
        change_message=message,
    )


class AdminRetailerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Retailer
        fields = ["id", "shop_name", "owner_name", "email", "phone",
                  "address", "business_type", "is_active", "created_at"]


class AdminRetailersView(generics.ListCreateAPIView):
    permission_classes = [IsPlatformAdministrator]
    queryset = Retailer.objects.order_by("-created_at")
    serializer_class = AdminRetailerSerializer

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            retailer = serializer.save()
        except IntegrityError:
            raise ValidationError("That account could not be created.")
        record_admin_action(request.user, retailer, ADDITION, "Created retailer and owner account from command center.")
        return Response(AdminRetailerSerializer(retailer).data, status=status.HTTP_201_CREATED)


class AdminRetailerStatusView(generics.UpdateAPIView):
    permission_classes = [IsPlatformAdministrator]
    queryset = Retailer.objects.all()
    http_method_names = ["patch", "options"]

    class StatusSerializer(serializers.ModelSerializer):
        class Meta:
            model = Retailer
            fields = ["shop_name", "owner_name", "email", "phone", "address", "business_type", "is_active"]

    serializer_class = StatusSerializer

    @transaction.atomic
    def perform_update(self, serializer):
        changed = [key for key, value in serializer.validated_data.items() if getattr(serializer.instance, key) != value]
        retailer = serializer.save()
        if changed:
            message = "Updated retailer fields: " + ", ".join(changed) + "."
            if "is_active" in changed:
                message += " Retailer " + ("activated." if retailer.is_active else "deactivated.")
            record_admin_action(self.request.user, retailer, CHANGE, message)
