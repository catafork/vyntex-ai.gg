from django.urls import path

from .views import DashboardView, ForecastView

from .admin_views import (
    AdminDashboardView,
    AdminProfileView,
)

urlpatterns = [

    path(
        "dashboard/",
        DashboardView.as_view(),
        name="business-dashboard"
    ),

    path(
        "forecast/",
        ForecastView.as_view(),
        name="business-forecast"
    ),

    path(
        "admin/dashboard/",
        AdminDashboardView.as_view(),
        name="platform-admin-dashboard"
    ),

    path(
        "admin/profile/",
        AdminProfileView.as_view(),
        name="platform-admin-profile"
    ),
]
