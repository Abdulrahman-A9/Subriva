"""
Tenants Serializers
"""
from rest_framework import serializers
from .models import Tenant, TenantSettings, TenantSubscription, Plan


class PlanSerializer(serializers.ModelSerializer):
    class Meta:
        model = Plan
        fields = [
            'id', 'name', 'slug', 'description',
            'price_monthly', 'price_yearly',
            'max_members', 'max_staff', 'max_storage_gb', 'max_branches',
            'has_attendance', 'has_billing', 'has_reports', 'has_mobile_app',
            'has_custom_domain', 'has_api_access', 'has_whitelabel',
            'has_multi_branch', 'has_advanced_reports',
            'is_active', 'is_public', 'sort_order',
        ]


class TenantSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = TenantSettings
        exclude = ['tenant']


class TenantSerializer(serializers.ModelSerializer):
    settings = TenantSettingsSerializer(read_only=True)
    plan_name = serializers.CharField(source='plan.name', read_only=True)

    class Meta:
        model = Tenant
        fields = [
            'id', 'name', 'slug', 'industry', 'owner_email', 'owner_name',
            'phone', 'city', 'country', 'timezone',
            'status', 'trial_ends_at', 'custom_domain', 'domain_verified',
            'plan', 'plan_name', 'settings',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'slug', 'schema_name', 'created_at', 'updated_at']


class TenantCreateSerializer(serializers.ModelSerializer):
    """Used when a new gym signs up"""
    class Meta:
        model = Tenant
        fields = ['name', 'industry', 'owner_email', 'owner_name', 'phone', 'city', 'country', 'plan']

    def validate_owner_email(self, value):
        from apps.core.models import User
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return value


class TenantSubscriptionSerializer(serializers.ModelSerializer):
    plan = PlanSerializer(read_only=True)
    tenant_name = serializers.CharField(source='tenant.name', read_only=True)

    class Meta:
        model = TenantSubscription
        fields = [
            'id', 'tenant', 'tenant_name', 'plan', 'status', 'billing_cycle',
            'current_period_start', 'current_period_end',
            'trial_end', 'amount_paid', 'currency',
            'created_at',
        ]
        read_only_fields = ['id', 'created_at']
