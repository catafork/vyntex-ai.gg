from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import transaction
from rest_framework import serializers

from .models import Retailer

User = get_user_model()


class RetailerSerializer(serializers.ModelSerializer):

    class Meta:
        model = Retailer

        fields = [
            "id",
            "shop_name",
            "owner_name",
            "email",
            "phone",
            "address",
            "business_type",
            "currency",
            "is_active",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "is_active",
            "created_at",
            "updated_at",
        ]


class RegisterSerializer(serializers.Serializer):

    username = serializers.CharField(max_length=150)
    password = serializers.CharField(
        write_only=True,
        trim_whitespace=False
    )

    email = serializers.EmailField()
    shop_name = serializers.CharField(max_length=200)
    owner_name = serializers.CharField(max_length=150)
    phone = serializers.CharField(max_length=20)
    address = serializers.CharField()

    business_type = serializers.CharField(
        max_length=100,
        default="Grocery Store"
    )

    def validate_username(self, value):

        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError(
                "Username already exists."
            )

        try:
            User._meta.get_field("username").run_validators(value)
        except ValidationError as exc:
            raise serializers.ValidationError(exc.messages)

        return value

    def validate(self, attrs):

        user = User(
            username=attrs["username"],
            email=attrs["email"]
        )

        try:
            validate_password(attrs["password"], user=user)
        except ValidationError as exc:
            raise serializers.ValidationError({
                "password": exc.messages
            })

        return attrs

    @transaction.atomic
    def create(self, validated_data):

        user = User.objects.create_user(
            username=validated_data["username"],
            email=validated_data["email"],
            password=validated_data["password"]
        )

        retailer = Retailer.objects.create(
            owner=user,
            shop_name=validated_data["shop_name"],
            owner_name=validated_data["owner_name"],
            email=validated_data["email"],
            phone=validated_data["phone"],
            address=validated_data["address"],
            business_type=validated_data["business_type"]
        )

        return retailer