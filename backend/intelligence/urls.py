from django.urls import path

from .views import DashboardView, ForecastView

from .admin_views import (
    AdminDashboardView,
    AdminProfileView, AdminRetailersView, AdminRetailerStatusView,
)

from .command_views import AdminRecordsView, AdminForecastView, AdminHealthView, AdminAccountStatusView, AdminInvoiceView

urlpatterns = [
    path("admin/accounts/<int:pk>/status/", AdminAccountStatusView.as_view()),
    path("admin/invoices/<int:pk>/", AdminInvoiceView.as_view()),
    path("admin/records/<str:section>/", AdminRecordsView.as_view()),
    path("admin/forecast/", AdminForecastView.as_view()),
    path("admin/health/", AdminHealthView.as_view()),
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
