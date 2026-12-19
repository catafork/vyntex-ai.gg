from django.urls import path

from .views import DashboardView, ForecastView

from .admin_views import (
    AdminDashboardView,
    AdminProfileView, AdminRetailersView, AdminRetailerStatusView,
)

urlpatterns = [
    path("admin/retailers/", AdminRetailersView.as_view()),
    path("admin/retailers/<int:pk>/", AdminRetailerStatusView.as_view()),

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
