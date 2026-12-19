from django.contrib import admin
from django.urls import path, include

from rest_framework.throttling import ScopedRateThrottle

from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
    TokenVerifyView,
)


class LoginView(TokenObtainPairView):

    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "login"


from .identity import IdentityView

urlpatterns = [
    path("api/auth/me/", IdentityView.as_view()),
    path("api/intelligence/", include("intelligence.urls")),
    path("api/expenses/", include("expenses.urls")),

    # Administration
    path("admin/", admin.site.urls),

    # Authentication
    path(
        "api/auth/login/",
        LoginView.as_view(),
        name="token_obtain_pair"
    ),

    path(
        "api/auth/refresh/",
        TokenRefreshView.as_view(),
        name="token_refresh"
    ),

    path(
        "api/auth/verify/",
        TokenVerifyView.as_view(),
        name="token_verify"
    ),

    # Retailer management
    path(
        "api/retailers/",
        include("retailers.urls")
    ),

    # Product management
    path(
        "api/products/",
        include("products.urls")
    ),

    # Sales and POS
    path(
        "api/sales/",
        include("sales.urls")
    ),

    # Customer and Udhaaro management
    path(
        "api/customers/",
        include("customers.urls")
    ),
]

