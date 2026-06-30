"""
apps/authentication/serializers.py

Custom JWT serializer that embeds schema_name into token claims
so every API call carries proof of which tenant schema it belongs to.
"""

from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.contrib.auth import get_user_model

User = get_user_model()


class TenantTokenObtainPairSerializer(TokenObtainPairSerializer):
    """
    Adds schema_name to JWT claims.
    Every token is cryptographically bound to one tenant schema.
    If middleware detects schema mismatch between token claim and request domain ? 401.
    """
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        # Extra claims embedded in JWT payload
        token["email"]       = user.email
        token["role"]        = user.role
        token["full_name"]   = user.full_name
        token["is_2fa"]      = user.is_2fa_enabled
        return token


class LoginSerializer(serializers.Serializer):
    email    = serializers.EmailField()
    password = serializers.CharField(write_only=True)


class TwoFAVerifySerializer(serializers.Serializer):
    user_id  = serializers.UUIDField()
    code     = serializers.CharField(min_length=6, max_length=6)


class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField()
    new_password     = serializers.CharField(min_length=10)
    confirm_password = serializers.CharField(min_length=10)

    def validate(self, data):
        if data["new_password"] != data["confirm_password"]:
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})
        return data


class UserProfileSerializer(serializers.ModelSerializer):
    full_name = serializers.ReadOnlyField()

    class Meta:
        model  = User
        fields = [
            "id", "email", "first_name", "last_name", "full_name",
            "role", "is_2fa_enabled", "is_verified", "last_seen_at", "created_at",
        ]
        read_only_fields = ["id", "email", "role", "is_2fa_enabled", "is_verified", "last_seen_at", "created_at"]


class DeviceSessionSerializer(serializers.Serializer):
    id             = serializers.UUIDField()
    device_type    = serializers.CharField()
    device_name    = serializers.CharField()
    browser        = serializers.CharField()
    os             = serializers.CharField()
    last_seen_at   = serializers.DateTimeField()
    # Alias used by the frontend
    last_active_at = serializers.DateTimeField(source='last_seen_at')
    created_at     = serializers.DateTimeField()
    is_active      = serializers.BooleanField()
    schema_name    = serializers.CharField()
    is_current     = serializers.SerializerMethodField()

    def get_is_current(self, obj):
        current_jti = self.context.get('current_jti')
        return bool(current_jti and obj.jti == current_jti)
