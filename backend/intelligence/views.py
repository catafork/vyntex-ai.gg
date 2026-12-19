from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError
from django.shortcuts import get_object_or_404

from retailers.models import Retailer
from .services import build_dashboard


class DashboardView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        retailer_id = request.query_params.get("retailer")
        days_value = request.query_params.get("days", "30")

        if not retailer_id or not retailer_id.isdecimal():
            raise ValidationError({
                "retailer": "A valid retailer ID is required."
            })

        try:
            days = int(days_value)
        except ValueError:
            raise ValidationError({
                "days": "Enter a valid number of days."
            })

        if days < 1 or days > 365:
            raise ValidationError({
                "days": "Reporting period must be between 1 and 365 days."
            })

        retailer = get_object_or_404(
            Retailer,
            id=retailer_id,
            owner=request.user,
            is_active=True
        )

        dashboard = build_dashboard(
            retailer=retailer,
            days=days
        )

        return Response(dashboard)

from .forecasting import build_forecast


class ForecastView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        retailer_id = request.query_params.get("retailer")

        if not retailer_id or not retailer_id.isdecimal():
            raise ValidationError({
                "retailer": "A valid retailer ID is required."
            })

        retailer = get_object_or_404(
            Retailer,
            id=retailer_id,
            owner=request.user,
            is_active=True
        )

        return Response(
            build_forecast(retailer)
        )
