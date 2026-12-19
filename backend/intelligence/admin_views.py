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
