"""
apps/platform/models.py

Platform-level models — live in the PUBLIC PostgreSQL schema.
These are NEVER accessible from within tenant schemas.

Models:
  - Tenant  (extends TenantMixin — triggers schema creation automatically)
  - Domain  (extends DomainMixin — subdomain + custom domain per tenant)
  - Plan    (subscription tiers)
  - TenantSubscription (which plan a tenant is on)
"""

import uuid
from django.db import models
from django_tenants.models import TenantMixin, DomainMixin
from encrypted_model_fields.fields import EncryptedCharField


class Plan(models.Model):
    class Interval(models.TextChoices):
        MONTHLY  = 'MONTHLY',  'Monthly'
        YEARLY   = 'YEARLY',   'Yearly'
        LIFETIME = 'LIFETIME', 'Lifetime'

    id   = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=100)
    slug = models.SlugField(unique=True)

    # Pricing
    price_monthly = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    price_yearly  = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    currency      = models.CharField(max_length=3, default='SAR')

    # Limits
    max_users        = models.PositiveIntegerField(default=10)
    max_branches     = models.PositiveIntegerField(default=1)
    max_storage_gb   = models.PositiveIntegerField(default=5)

    # Feature Flags
    has_attendance    = models.BooleanField(default=True)
    has_billing       = models.BooleanField(default=True)
    has_reports       = models.BooleanField(default=False)
    has_mobile_app    = models.BooleanField(default=False)
    has_multi_branch  = models.BooleanField(default=False)
    has_custom_domain = models.BooleanField(default=False)
    has_api_access    = models.BooleanField(default=False)
    has_white_label   = models.BooleanField(default=False)

    is_active   = models.BooleanField(default=True)
    is_featured = models.BooleanField(default=False)
    order       = models.PositiveIntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        app_label = 'platform'
        ordering = ['order', 'price_monthly']

    def __str__(self):
        return self.name


class Tenant(TenantMixin):
    """
    Core tenant record — extending django-tenants TenantMixin.
    On save(), TenantMixin automatically:
      1. Creates a new PostgreSQL schema named self.schema_name
      2. Runs all TENANT_APPS migrations inside that schema
    Platform owner CANNOT access tenant schema without explicit grant.
    """
    class Status(models.TextChoices):
        TRIAL     = 'TRIAL',     'Trial'
        ACTIVE    = 'ACTIVE',    'Active'
        SUSPENDED = 'SUSPENDED', 'Suspended'
        CANCELLED = 'CANCELLED', 'Cancelled'

    class Industry(models.TextChoices):
        GYM         = 'GYM',         'Gym / Fitness'
        CLINIC      = 'CLINIC',      'Clinic'
        SCHOOL      = 'SCHOOL',      'School'
        COWORKING   = 'COWORKING',   'Coworking Space'
        RESTAURANT  = 'RESTAURANT',  'Restaurant'
        RENTALS     = 'RENTALS',     'Rentals'
        OTHER       = 'OTHER',       'Other'

    id   = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=200)
    slug = models.SlugField(unique=True)          # used as subdomain prefix

    industry = models.CharField(max_length=20, choices=Industry.choices, default=Industry.GYM)
    status   = models.CharField(max_length=20, choices=Status.choices, default=Status.TRIAL)

    plan = models.ForeignKey(
        Plan, on_delete=models.PROTECT, null=True, blank=True,
        related_name='tenants',
    )

    # Contact (encrypted at rest)
    owner_name  = models.CharField(max_length=200)
    owner_email = EncryptedCharField(max_length=255)
    phone       = EncryptedCharField(max_length=30, blank=True, default='')
    city        = models.CharField(max_length=100, blank=True, default='')
    country     = models.CharField(max_length=2, default='SA')

    # Trial / Subscription tracking
    trial_ends_at  = models.DateTimeField(null=True, blank=True)
    suspended_at   = models.DateTimeField(null=True, blank=True)
    suspended_reason = models.TextField(blank=True, default='')

    # Storage — per-tenant isolated bucket prefix
    storage_prefix = models.CharField(max_length=100, unique=True, blank=True)

    # Branding
    logo_url         = models.URLField(blank=True, default='')
    color_primary    = models.CharField(max_length=7, default='#6366f1')
    color_secondary  = models.CharField(max_length=7, default='#8b5cf6')
    color_accent     = models.CharField(max_length=7, default='#06b6d4')

    # Regional
    timezone    = models.CharField(max_length=50, default='Asia/Riyadh')
    language    = models.CharField(max_length=10, default='ar')
    currency    = models.CharField(max_length=3, default='SAR')

    # django-tenants required field
    auto_create_schema = True

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        app_label = 'platform'

    def __str__(self):
        return f'{self.name} ({self.schema_name})'

    def save(self, *args, **kwargs):
        # Auto-generate storage prefix from schema name
        if not self.storage_prefix:
            self.storage_prefix = f'tenant_{self.schema_name}'
        super().save(*args, **kwargs)


class Domain(DomainMixin):
    """
    One Tenant can have multiple domains:
      - Auto-generated subdomain: {slug}.yourplatform.com  (is_primary=True)
      - Optional custom domain:   app.customerdomain.com   (verified separately)
    """
    class DomainType(models.TextChoices):
        SUBDOMAIN     = 'SUBDOMAIN',     'Subdomain'
        CUSTOM_DOMAIN = 'CUSTOM_DOMAIN', 'Custom Domain'

    domain_type  = models.CharField(max_length=20, choices=DomainType.choices, default=DomainType.SUBDOMAIN)
    is_verified  = models.BooleanField(default=False)       # for custom domains, DNS TXT record check
    verify_token = models.CharField(max_length=64, blank=True, default='')
    verified_at  = models.DateTimeField(null=True, blank=True)
    created_at   = models.DateTimeField(auto_now_add=True)

    class Meta:
        app_label = 'platform'

    def __str__(self):
        return self.domain


class TenantSubscription(models.Model):
    """
    Tracks subscription lifecycle — used for billing engine & auto-suspend.
    Lives in public schema but references tenant (also public).
    """
    class Status(models.TextChoices):
        TRIALING  = 'TRIALING',  'Trialing'
        ACTIVE    = 'ACTIVE',    'Active'
        PAST_DUE  = 'PAST_DUE',  'Past Due'
        CANCELLED = 'CANCELLED', 'Cancelled'
        UNPAID    = 'UNPAID',    'Unpaid'

    class Interval(models.TextChoices):
        MONTHLY = 'MONTHLY', 'Monthly'
        YEARLY  = 'YEARLY',  'Yearly'

    id     = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    tenant = models.OneToOneField(Tenant, on_delete=models.CASCADE, related_name='subscription')
    plan   = models.ForeignKey(Plan, on_delete=models.PROTECT, related_name='subscriptions')

    status   = models.CharField(max_length=20, choices=Status.choices, default=Status.TRIALING)
    interval = models.CharField(max_length=10, choices=Interval.choices, default=Interval.MONTHLY)

    # Dates
    current_period_start = models.DateTimeField(null=True, blank=True)
    current_period_end   = models.DateTimeField(null=True, blank=True)
    trial_end            = models.DateTimeField(null=True, blank=True)
    cancelled_at         = models.DateTimeField(null=True, blank=True)

    # External payment gateway references (encrypted)
    stripe_subscription_id  = EncryptedCharField(max_length=255, blank=True, default='')
    moyasar_subscription_id = EncryptedCharField(max_length=255, blank=True, default='')

    # Pricing at time of subscription (snapshot)
    amount   = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    currency = models.CharField(max_length=3, default='SAR')

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        app_label = 'platform'

    def __str__(self):
        return f'{self.tenant.name} — {self.plan.name} ({self.status})'
