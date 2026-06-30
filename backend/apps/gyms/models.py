"""
AtlasCore — Gyms App Models
GymProfile, Branch, MembershipPlan (gym-level)
"""
import uuid
from django.db import models
from django.utils.translation import gettext_lazy as _
from django.core.validators import MinValueValidator


class GymProfile(models.Model):
    """
    Extended gym profile — one per tenant.
    Stores gym-specific information beyond the base Tenant model.
    """
    id           = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    # Business Info
    business_name     = models.CharField(max_length=255)
    commercial_reg_no = models.CharField(max_length=100, blank=True, help_text="رقم السجل التجاري")
    vat_number        = models.CharField(max_length=50, blank=True, help_text="الرقم الضريبي")
    website           = models.URLField(blank=True, null=True)

    # Operations
    opens_at      = models.TimeField(null=True, blank=True)
    closes_at     = models.TimeField(null=True, blank=True)
    working_days  = models.JSONField(default=list, help_text="['Mon','Tue','Wed','Thu','Fri']")

    # Social
    instagram_url = models.URLField(blank=True, null=True)
    twitter_url   = models.URLField(blank=True, null=True)
    snapchat_url  = models.URLField(blank=True, null=True)

    # Capacity
    total_capacity = models.IntegerField(default=0, help_text="Max members at one time")

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        app_label    = 'gyms'
        db_table = 'gym_profiles'
        verbose_name = _('Gym Profile')
        verbose_name_plural = _('Gym Profiles')

    def __str__(self):
        return f"Gym: {self.business_name}"


class Branch(models.Model):
    """
    Gym branches / locations.
    Requires has_multi_branch feature on the plan.
    """
    id      = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name    = models.CharField(max_length=255)
    address = models.TextField(blank=True)
    city    = models.CharField(max_length=100, blank=True)
    phone   = models.CharField(max_length=20, blank=True)
    is_main = models.BooleanField(default=False)

    latitude  = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)

    is_active  = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        app_label    = 'gyms'
        db_table     = 'branches'
        verbose_name = _('Branch')
        indexes      = [models.Index(fields=['is_active'])]

    def __str__(self):
        return self.name


class MembershipPlan(models.Model):
    """
    Gym-level membership plans — what the gym sells to its members.
    Not to be confused with the platform-level Plan (what the gym pays us).

    Example: Bronze (1 month SAR 200), Gold (3 months SAR 500), Platinum (1 year SAR 1800)
    """

    class DurationUnit(models.TextChoices):
        DAYS   = 'DAYS',   _('Days')
        MONTHS = 'MONTHS', _('Months')
        YEARS  = 'YEARS',  _('Years')

    class Category(models.TextChoices):
        STANDARD  = 'STANDARD',  _('Standard')
        PREMIUM   = 'PREMIUM',   _('Premium')
        VIP       = 'VIP',       _('VIP')
        KIDS      = 'KIDS',      _('Kids')
        CORPORATE = 'CORPORATE', _('Corporate')
        TRIAL     = 'TRIAL',     _('Trial')

    id              = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    branch          = models.ForeignKey(Branch, on_delete=models.SET_NULL, null=True, blank=True,
                                        related_name='membership_plans',
                                        help_text="NULL = available at all branches")

    name          = models.CharField(max_length=255)
    description   = models.TextField(blank=True)
    category      = models.CharField(max_length=20, choices=Category.choices, default=Category.STANDARD)

    # Pricing
    price         = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)])
    currency      = models.CharField(max_length=3, default='SAR')

    # Duration
    duration_value = models.IntegerField(validators=[MinValueValidator(1)])
    duration_unit  = models.CharField(max_length=10, choices=DurationUnit.choices, default=DurationUnit.MONTHS)

    # Features
    freeze_allowed_days     = models.IntegerField(default=0, help_text="Days the member can freeze membership")
    max_freeze_times        = models.IntegerField(default=1)
    guest_passes_per_month  = models.IntegerField(default=0)
    access_all_branches     = models.BooleanField(default=False)

    # Availability
    is_active       = models.BooleanField(default=True, db_index=True)
    is_visible      = models.BooleanField(default=True, help_text="Show in member-facing app")
    max_members     = models.IntegerField(null=True, blank=True, help_text="Null = unlimited")
    sort_order      = models.IntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        app_label    = 'gyms'
        db_table     = 'membership_plans'
        ordering     = ['sort_order', 'price']
        verbose_name = _('Membership Plan')
        indexes      = [models.Index(fields=['is_active', 'category'])]

    def __str__(self):
        return f"{self.name} — SAR {self.price} / {self.duration_value} {self.duration_unit}"
