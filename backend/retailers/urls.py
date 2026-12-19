from django.urls import path

from .views import (
    RegisterView,
    RetailerListView,
    RetailerDetailView
)


urlpatterns = [

    path(
        "register/",
        RegisterView.as_view(),
        name="retailer-register"
    ),

    path(
        "",
        RetailerListView.as_view(),
        name="retailer-list"
    ),

    path(
        "<int:pk>/",
        RetailerDetailView.as_view(),
        name="retailer-detail"
    ),
]