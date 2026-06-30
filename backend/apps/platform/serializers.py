"""
apps/platform/serializers.py
"""

from rest_framework import serializers
from django.db import connection
from django.utils import timezone
from datetime import timedelta
import secrets

from .models import Plan, Tenant, Domain, TenantSubscription


class PlanSerializer(serializers.ModelSerializer):
    class Meta:
        model = Plan
        fields = [
            'id', 'name', 'slug',
            'price_monthly', 'price_yearly', 'currency',
            'max_users', 'max_branches', 'max_storage_gb',
            'has_attendance', 'has_billing', 'has_reports',
            'has_mobile_app', 'has_multi_branch', 'has_custom_domain',
            'has_api_access', 'has_white_label',
            'is_featured', 'order',
        ]


class DomainSerializer(serializers.ModelSerializer):
    class Meta:
        model  = Domain
        fields = ['id', 'domain', 'domain_type', 'is_primary', 'is_verified', 'created_at']
        read_only_fields = ['is_verified', 'created_at']


class TenantSerializer(serializers.ModelSerializer):
    subscription_status = serializers.SerializerMethodField()
    plan_name           = serializers.SerializerMethodField()
    domains             = DomainSerializer(many=True, read_only=True)

    class Meta:
        model = Tenant
        fields = [
            'id', 'name', 'slug', 'schema_name', 'industry', 'status',
            'city', 'country', 'timezone', 'language', 'currency',
            'logo_url', 'color_primary', 'color_secondary', 'color_accent',
            'trial_ends_at', 'created_at', 'updated_at',
            'subscription_status', 'plan_name', 'domains',
        ]
        read_only_fields = ['id', 'slug', 'schema_name', 'created_at', 'updated_at', 'status']

    def get_subscription_status(self, obj):
        try:
            return obj.subscription.status
        except Exception:
            return None

    def get_plan_name(self, obj):
        try:
            return obj.plan.name if obj.plan else None
        except Exception:
            return None


class TenantSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model  = Tenant
        fields = [
            'name', 'city', 'country', 'timezone', 'language', 'currency',
            'logo_url', 'color_primary', 'color_secondary', 'color_accent',
        ]


class TenantRegisterSerializer(serializers.Serializer):
    # Company info
    company_name = serializers.CharField(max_length=200)
    industry     = serializers.ChoiceField(choices=Tenant.Industry.choices)
    city         = serializers.CharField(max_length=100, required=False, default='')
    country      = serializers.CharField(max_length=2, default='SA')

    # Owner info
    owner_name    = serializers.CharField(max_length=200)
    owner_email   = serializers.EmailField()
    phone         = serializers.CharField(max_length=30, required=False, default='')
    password      = serializers.CharField(min_length=10, write_only=True)

    # Plan
    plan_slug = serializers.CharField(required=False, default='trial')

    def validate_owner_email(self, value):
        from apps.core.models import User
        if User.objects.filter(email=value.lower()).exists():
            raise serializers.ValidationError('An account with this email already exists.')
        return value.lower()

    def validate_company_name(self, value):
        val = value.strip()
        if not val:
            raise serializers.ValidationError('Company name is required.')
        return val

    def create(self, validated_data):
        """
        Full tenant creation flow:
          1. Compute unique schema_name and slug
          2. Create Tenant record → django-tenants auto-creates PostgreSQL schema
          3. Create subdomain record
          4. Create TenantSubscription (trial)
          5. Create admin User inside the new tenant's schema
        """
        from apps.core.models import User
        from django_tenants.utils import schema_context
        from django.utils.text import slugify
        import re

        name         = validated_data['company_name']
        industry     = validated_data['industry']
        owner_name   = validated_data['owner_name']
        owner_email  = validated_data['owner_email']
        phone        = validated_data.get('phone', '')
        city         = validated_data.get('city', '')
        country      = validated_data.get('country', 'SA')
        password     = validated_data['password']
        plan_slug    = validated_data.get('plan_slug', 'trial')

        # ── Generate unique slug and schema_name ─────────────────────────────
        base_slug = slugify(name)[:40]
        slug = base_slug
        counter = 1
        while Tenant.objects.filter(slug=slug).exists():
            slug = f'{base_slug}-{counter}'
            counter += 1

        # schema_name: lowercase letters + numbers + underscore only
        schema_name = re.sub(r'[^a-z0-9_]', '_', slug.replace('-', '_'))

        # ── Find plan ─────────────────────────────────────────────────────────
        try:
            plan = Plan.objects.get(slug=plan_slug)
        except Plan.DoesNotExist:
            plan = Plan.objects.filter(is_active=True).order_by('price_monthly').first()

        # ── Create Tenant (auto-creates PostgreSQL schema) ────────────────────
        tenant = Tenant.objects.create(
            name=name,
            slug=slug,
            schema_name=schema_name,
            industry=industry,
            owner_name=owner_name,
            owner_email=owner_email,
            phone=phone,
            city=city,
            country=country,
            plan=plan,
            status=Tenant.Status.TRIAL,
        )

        # ── Create primary subdomain ──────────────────────────────────────────
        from django.conf import settings
        platform_domain = getattr(settings, 'PLATFORM_DOMAIN', 'yourplatform.com')
        Domain.objects.create(
            domain=f'{slug}.{platform_domain}',
            tenant=tenant,
            is_primary=True,
            domain_type=Domain.DomainType.SUBDOMAIN,
            is_verified=True,
        )

        # ── Create TenantSubscription (trial) ─────────────────────────────────
        trial_end = timezone.now() + timedelta(days=14)
        TenantSubscription.objects.create(
            tenant=tenant,
            plan=plan,
            status=TenantSubscription.Status.TRIALING,
            trial_end=trial_end,
            amount=0,
        )

        # Update tenant trial_ends_at
        tenant.trial_ends_at = trial_end
        tenant.save(update_fields=['trial_ends_at'])

        # ── Create admin user INSIDE the tenant's schema ──────────────────────
        with schema_context(schema_name):
            names = owner_name.split(' ', 1)
            user = User.objects.create_user(
                email=owner_email,
                password=password,
                first_name=names[0],
                last_name=names[1] if len(names) > 1 else '',
                role=User.Role.TENANT_ADMIN,
                is_verified=True,
            )

        return tenant, user
