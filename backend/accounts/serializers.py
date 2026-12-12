import re

from rest_framework import serializers
from .models import User


class RegisterSerializer(serializers.ModelSerializer):

    password = serializers.CharField(
        write_only=True,
        min_length=8
    )

    confirm_password = serializers.CharField(
        write_only=True
    )

    class Meta:
        model = User

        fields = [
            'id',
            'username',
            'first_name',
            'last_name',
            'email',
            'mobile_number',
            'date_of_birth',
            'address',
            'password',
            'confirm_password',
        ]

        read_only_fields = ['id']

    def validate_username(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Username cannot be empty."
            )

        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError(
                "This username is already taken. Please choose another."
            )

        return value

    def validate_email(self, value):
        value = value.strip().lower()

        if not re.fullmatch(
            r'[a-zA-Z0-9._%+-]+@gmail\.com',
            value
        ):
            raise serializers.ValidationError(
                "Please enter a valid Gmail address ending with @gmail.com."
            )

        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(
                "This email address is already registered."
            )

        return value

    def validate_mobile_number(self, value):
        value = value.strip()

        if not re.fullmatch(r'[0-9]{10}', value):
            raise serializers.ValidationError(
                "Mobile number must contain exactly 10 digits."
            )

        if User.objects.filter(mobile_number=value).exists():
            raise serializers.ValidationError(
                "This mobile number is already registered."
            )

        return value

    def validate_password(self, value):

        if len(value) < 8:
            raise serializers.ValidationError(
                "Password must contain at least 8 characters."
            )

        if not re.search(r'[A-Z]', value):
            raise serializers.ValidationError(
                "Password must contain at least one uppercase letter."
            )

        if not re.search(r'[0-9]', value):
            raise serializers.ValidationError(
                "Password must contain at least one digit."
            )

        if not re.search(r'[^A-Za-z0-9]', value):
            raise serializers.ValidationError(
                "Password must contain at least one special character."
            )

        return value

    def validate(self, data):

        if data['password'] != data['confirm_password']:
            raise serializers.ValidationError({
                'confirm_password': 'Passwords do not match.'
            })

        return data

    def create(self, validated_data):

        validated_data.pop('confirm_password')

        user = User.objects.create_user(
            username=validated_data['username'],
            first_name=validated_data.get('first_name', ''),
            last_name=validated_data.get('last_name', ''),
            email=validated_data['email'],
            mobile_number=validated_data['mobile_number'],
            date_of_birth=validated_data.get('date_of_birth'),
            address=validated_data.get('address', ''),
            password=validated_data['password'],
            approval_status='Pending'
        )

        return user


class AdminUserSerializer(serializers.ModelSerializer):

    class Meta:
        model = User

        fields = [
            'id',
            'username',
            'first_name',
            'last_name',
            'email',
            'mobile_number',
            'date_of_birth',
            'address',
            'approval_status',
            'email_verified',
            'phone_verified',
            'rejection_reason',
            'date_joined',
        ]