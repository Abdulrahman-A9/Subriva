"""
AtlasCore — Tenants Models
Tenant (Gym/Company), Plan, FeatureFlag, TenantSettings (white-label)
"""
import uuid
from django.db import models
from django.utils.translation import gettext_lazy as _
from django.utils import timezone


# ─── Plan ─────────────────────────────────────────────────────────────────────

class Plan(models.Model):
    """
    Subscription plans sold on the platform.
    e.g. Starter / Growth / Pro
    """

    class BillingCycle(models.TextChoices):
        MONTHLY = 'MONTHLY', _('Monthly')
        YEARLY  = 'YEARLY',  _('Yearly')

    id          = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name        = models.CharField(max_length=100, unique=True)
    slug        = models.SlugField(max_length=100, unique=True)
    description = models.TextField(blank=True)

    # Pricing
    price_monthly = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    price_yearly  = models.DecimalField(max_digits=10, decimal_places=2, default=0)

    # Limits
    max_members       = models.IntegerField(default=200,  help_text="Max gym members allowed")
    max_staff         = models.IntegerField(default=10,   help_text="Max staff users")
    max_storage_gb    = models.DecimalField(max_digits=8, decimal_places=2, default=5)
    max_branches      = models.IntegerField(default=1,    help_text="Max gym branches/locations")

    # Feature toggles — what's included in this plan
    has_attendance       = models.BooleanField(default=True)
    has_billing          = models.BooleanField(default=True)
    has_reports          = models.BooleanField(default=True)
    has_mobile_app       = models.BooleanField(default=False)
    has_custom_domain    = models.BooleanField(default=False)
    has_api_access       = models.BooleanField(default=False)
    has_whitelabel       = models.BooleanField(default=False)
    has_multi_branch     = models.BooleanField(default=False)
    has_advanced_reports = models.BooleanField(default=False)

    # Status
    is_active  = models.BooleanField(default=True, db_index=True)
    is_public  = models.BooleanField(default=True, help_text="Visible on pricing page")
    sort_order = models.IntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table   = 'plans'
        ordering   = ['sort_order', 'price_monthly']
        verbose_name = _('Plan')
        verbose_name_plural = _('Plans')

    def __str__(self):
        return f"{self.name} (SAR {self.price_monthly}/mo)"


# ─── Tenant ───────────────────────────────────────────────────────────────────

class Tenant(models.Model):
    """
    Represents a company (gym) on the platform.
    Each tenant is fully isolated from all others (RLS).
    """

    class Status(models.TextChoices):
        ACTIVE    = 'ACTIVE',    _('Active')
        TRIAL     = 'TRIAL',     _('Trial')
        SUSPENDED = 'SUSPENDED', _('Suspended')
        CANCELLED = 'CANCELLED', _('Cancelled')
        PENDING   = 'PENDING',   _('Pending Setup')

    class Industry(models.TextChoices):
        GYM       = 'GYM',       _('Gym & Fitness')
        CLINIC    = 'CLINIC',    _('Clinic')
        SCHOOL    = 'SCHOOL',    _('School / Academy')
        COWORKING = 'COWORKING', _('Coworking Space')
        OTHER     = 'OTHER',     _('Other')

    # ── Identity ──────────────────────────────────────────────────────────────
    id           = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name         = models.CharField(max_length=255, db_index=True)
    slug         = models.SlugField(max_length=100, unique=True, db_index=True,
                                    help_text="Used in subdomain: slug.yourplatform.com")
    industry     = models.CharField(max_length=30, choices=Industry.choices, default=Industry.GYM)

    # ── Contact ───────────────────────────────────────────────────────────────
    owner_email  = models.EmailField(db_index=True)
    owner_name   = models.CharField(max_length=255)
    phone        = models.CharField(max_length=20, blank=True)
    address      = models.TextField(blank=True)
    city         = models.CharField(max_length=100, blank=True)
    country      = models.CharField(max_length=100, default='Saudi Arabia')
    timezone     = models.CharField(max_length=50, default='Asia/Riyadh')

    # ── Plan & Status ─────────────────────────────────────────────────────────
    plan          = models.ForeignKey(Plan, on_delete=models.PROTECT, null=True, related_name='tenants')
    status        = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING, db_index=True)
    trial_ends_at = models.DateTimeField(null=True, blank=True)

    # ── Domain ────────────────────────────────────────────────────────────────
    custom_domain  = models.CharField(max_length=255, blank=True, null=True, unique=True,
                                      help_text="e.g. app.gymname.com (optional)")
    domain_verified = models.BooleanField(default=False)

    # ── Metadata ──────────────────────────────────────────────────────────────
    metadata    = models.JSONField(default=dict, help_text="Flexible extra data")
    schema_name = models.CharField(max_length=63, unique=True, db_index=True,
                                   help_text="PostgreSQL schema name for this tenant (auto-generated)")

    # ── Timestamps ────────────────────────────────────────────────────────────
    created_at    = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at    = models.DateTimeField(auto_now=True)
    suspended_at  = models.DateTimeField(null=True, blank=True)
    cancelled_at  = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'tenants'
        verbose_name = _('Tenant')
        verbose_name_plural = _('Tenants')
        indexes = [
            models.Index(fields=['slug']),
            models.Index(fields=['status']),
            models.Index(fields=['owner_email']),
        ]

    def __str__(self):
        return f"{self.name} [{self.status}]"

    # ── Helpers ───────────────────────────────────────────────────────────────
    @property
    def is_active(self):
        return self.status in (self.Status.ACTIVE, self.Status.TRIAL)

    @property
    def is_on_trial(self):
        return self.status == self.Status.TRIAL

    @property
    def trial_expired(self):
        if self.trial_ends_at:
            return timezone.now() > self.trial_ends_at
        return False

    def suspend(self):
        self.status = self.Status.SUSPENDED
        self.suspended_at = timezone.now()
        self.save(update_fields=['status', 'suspended_at'])

    def activate(self):
        self.status = self.Status.ACTIVE
        self.suspended_at = None
        self.save(update_fields=['status', 'suspended_at'])

    def has_feature(self, feature: str) -> bool:
        """Check if tenant's plan includes a feature flag"""
        if not self.plan:
            return False
        return getattr(self.plan, f'has_{feature}', False)


# ─── Tenant Settings (White-Label) ────────────────────────────────────────────

class TenantSettings(models.Model):
    """
    White-label branding & configuration per tenant.
    One-to-one with Tenant.
    """

    tenant         = models.OneToOneField(Tenant, on_delete=models.CASCADE, related_name='settings')

    # ── Branding ──────────────────────────────────────────────────────────────
    logo_url       = models.URLField(blank=True, null=True)
    favicon_url    = models.URLField(blank=True, null=True)
    app_name       = models.CharField(max_length=100, blank=True, help_text="Overrides platform name for this tenant")

    # ── Theme Colors (CSS Variables) ──────────────────────────────────────────
    color_primary   = models.CharField(max_length=7, default='#2563EB', help_text="Hex color")
    color_secondary = models.CharField(max_length=7, default='#7C3AED', help_text="Hex color")
    color_accent    = models.CharField(max_length=7, default='#10B981',  help_text="Hex color")
    dark_mode_default = models.BooleanField(default=False)

    # ── Locale ────────────────────────────────────────────────────────────────
    default_language = models.CharField(max_length=10, default='ar',
                                        choices=[('ar', 'Arabic'), ('en', 'English')])
    currency         = models.CharField(max_length=3, default='SAR')
    date_format      = models.CharField(max_length=20, default='DD/MM/YYYY')

    # ── Notifications ─────────────────────────────────────────────────────────
    email_notifications_enabled = models.BooleanField(default=True)
    sms_notifications_enabled   = models.BooleanField(default=False)
    push_notifications_enabled  = models.BooleanField(default=True)

    # ── Custom CSS (advanced) ─────────────────────────────────────────────────
    custom_css = models.TextField(blank=True, help_text="Tenant-level CSS overrides")

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'tenant_settings'
        verbose_name = _('Tenant Settings')
        verbose_name_plural = _('Tenant Settings')

    def __str__(self):
        return f"Settings → {self.tenant.name}"


# ─── Tenant Subscription ──────────────────────────────────────────────────────

class TenantSubscription(models.Model):
    """
    Active subscription record linking a tenant to a plan.
    """

    class Status(models.TextChoices):
        ACTIVE    = 'ACTIVE',    _('Active')
        PAST_DUE  = 'PAST_DUE',  _('Past Due')
        CANCELLED = 'CANCELLED', _('Cancelled')
        TRIALING  = 'TRIALING',  _('Trialing')

    class BillingCycle(models.TextChoices):
        MONTHLY = 'MONTHLY', _('Monthly')
        YEARLY  = 'YEARLY',  _('Yearly')

    id             = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    tenant         = models.ForeignKey(Tenant, on_delete=models.CASCADE, related_name='subscriptions')
    plan           = models.ForeignKey(Plan, on_delete=models.PROTECT, related_name='subscriptions')
    status         = models.CharField(max_length=20, choices=Status.choices, default=Status.TRIALING, db_index=True)
    billing_cycle  = models.CharField(max_length=10, choices=BillingCycle.choices, default=BillingCycle.MONTHLY)

    current_period_start = models.DateTimeField()
    current_period_end   = models.DateTimeField(db_index=True)
    cancelled_at         = models.DateTimeField(null=True, blank=True)
    trial_end            = models.DateTimeField(null=True, blank=True)

    # Payment gateway reference
    stripe_subscription_id  = models.CharField(max_length=255, blank=True, null=True)
    moyasar_subscription_id = models.CharField(max_length=255, blank=True, null=True)

    amount_paid = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    currency    = models.CharField(max_length=3, default='SAR')

    created_at  = models.DateTimeField(auto_now_add=True)
    updated_at  = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'tenant_subscriptions'
        ordering = ['-created_at']
        verbose_name = _('Tenant Subscription')
        verbose_name_plural = _('Tenant Subscriptions')
        indexes = [
            models.Index(fields=['tenant', 'status']),
            models.Index(fields=['current_period_end']),
        ]

    def __str__(self):
        return f"{self.tenant.name} → {self.plan.name} [{self.status}]"

    @property
    def is_active(self):
        return self.status in (self.Status.ACTIVE, self.Status.TRIALING)

    @property
    def is_expired(self):
        return timezone.now() > self.current_period_end
