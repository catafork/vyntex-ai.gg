from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from django.db import IntegrityError

from .models import Retailer
from .serializers import (
    RetailerSerializer,
    RegisterSerializer
)


class RegisterView(generics.CreateAPIView):

    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]

    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "register"

    def create(self, request, *args, **kwargs):

        serializer = self.get_serializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        try:
            retailer = serializer.save()
        except IntegrityError:
            return Response(
                {"detail": "Account could not be created."},
                status=status.HTTP_400_BAD_REQUEST
            )

        return Response(
            {
                "message": "Account created successfully.",
                "retailer": RetailerSerializer(retailer).data
            },
            status=status.HTTP_201_CREATED
        )


class RetailerListView(generics.ListAPIView):

    serializer_class = RetailerSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):

        return Retailer.objects.filter(
            owner=self.request.user,
            is_active=True
        )


class RetailerDetailView(generics.RetrieveUpdateAPIView):

    serializer_class = RetailerSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):

        return Retailer.objects.filter(
            owner=self.request.user,
            is_active=True
        )