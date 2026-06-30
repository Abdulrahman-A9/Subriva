"""
AtlasCore — Members App Models
Member, Membership (subscription), Attendance, MemberFreeze
"""
import uuid
from django.db import models
from django.utils.translation import gettext_lazy as _
from django.utils import timezone
from django.core.validators import MinValueValidator
from dateutil.relativedelta import relativedelta


class Member(models.Model):
    """
    A gym member — always linked to a tenant and a User account.
    """

    class Gender(models.TextChoices):
        MALE    = 'M', _('Male')
        FEMALE  = 'F', _('Female')
        OTHER   = 'O', _('Other')

    class Status(models.TextChoices):
        ACTIVE   = 'ACTIVE',   _('Active')
        INACTIVE = 'INACTIVE', _('Inactive')
        FROZEN   = 'FROZEN',   _('Frozen')
        EXPIRED  = 'EXPIRED',  _('Expired')

    id          = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user        = models.OneToOneField('core.User', on_delete=models.CASCADE, related_name='member_profile',
                                        null=True, blank=True)

    # Personal Info
    first_name    = models.CharField(max_length=100)
    last_name     = models.CharField(max_length=100)
    email         = models.EmailField(db_index=True)
    phone         = models.CharField(max_length=20, blank=True)
    gender        = models.CharField(max_length=1, choices=Gender.choices, blank=True)
    date_of_birth = models.DateField(null=True, blank=True)
    national_id   = models.CharField(max_length=50, blank=True)
    photo_url     = models.URLField(blank=True, null=True)

    # Emergency Contact
    emergency_contact_name  = models.CharField(max_length=255, blank=True)
    emergency_contact_phone = models.CharField(max_length=20, blank=True)

    # Member Number (auto-generated per tenant)
    member_number = models.CharField(max_length=50, db_index=True)

    # Status
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.INACTIVE, db_index=True)

    # Notes
    health_notes = models.TextField(blank=True, help_text="Medical conditions, injuries, etc.")
    internal_notes = models.TextField(blank=True, help_text="Staff-only notes")

    created_at  = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at  = models.DateTimeField(auto_now=True)

    class Meta:
        app_label      = 'members'
        db_table       = 'members'
        verbose_name   = _('Member')
        unique_together = [['email'], ['member_number']]
        indexes = [
            models.Index(fields=['status']),
            models.Index(fields=['created_at']),
            models.Index(fields=['status', 'created_at']),        # dashboard active members count
            models.Index(fields=['first_name', 'last_name']),     # sorted member list
        ]

    def __str__(self):
        return f"{self.first_name} {self.last_name}"

    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}"

    @property
    def active_membership(self):
        return self.memberships.filter(
            status=Membership.Status.ACTIVE
        ).order_by('-start_date').first()


class Membership(models.Model):
    """
    A member's active subscription to a gym membership plan.
    """

    class Status(models.TextChoices):
        ACTIVE    = 'ACTIVE',    _('Active')
        EXPIRED   = 'EXPIRED',   _('Expired')
        FROZEN    = 'FROZEN',    _('Frozen')
        CANCELLED = 'CANCELLED', _('Cancelled')

    id     = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    member = models.ForeignKey(Member, on_delete=models.CASCADE, related_name='memberships')
    plan   = models.ForeignKey('gyms.MembershipPlan', on_delete=models.PROTECT, related_name='memberships')

    # Dates
    start_date = models.DateField(db_index=True)
    end_date   = models.DateField(db_index=True)

    # Status
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.ACTIVE, db_index=True)

    # Financials
    price_paid = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)])
    discount   = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    currency   = models.CharField(max_length=3, default='SAR')

    # Notes
    notes = models.TextField(blank=True)

    # Freeze tracking
    total_freeze_days_used = models.IntegerField(default=0)

    created_by = models.ForeignKey('core.User', on_delete=models.SET_NULL, null=True, related_name='created_memberships')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        app_label    = 'members'
        db_table     = 'memberships'
        ordering     = ['-start_date']
        verbose_name = _('Membership')
        indexes      = [
            models.Index(fields=['status']),
            models.Index(fields=['member', 'status']),
            models.Index(fields=['end_date']),
            models.Index(fields=['member', 'status', 'end_date']),  # active_membership lookup
            models.Index(fields=['status', 'end_date']),             # expiring memberships query
        ]

    def __str__(self):
        return f"{self.member.full_name} → {self.plan.name} ({self.start_date} to {self.end_date})"

    @property
    def is_active(self):
        return self.status == self.Status.ACTIVE and self.end_date >= timezone.now().date()

    @property
    def days_remaining(self):
        if self.end_date >= timezone.now().date():
            return (self.end_date - timezone.now().date()).days
        return 0


class MemberFreeze(models.Model):
    """
    Records a membership freeze period.
    """
    id         = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    membership = models.ForeignKey(Membership, on_delete=models.CASCADE, related_name='freezes')
    start_date = models.DateField()
    end_date   = models.DateField()
    reason     = models.TextField(blank=True)
    approved_by = models.ForeignKey('core.User', on_delete=models.SET_NULL, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        app_label    = 'members'
        db_table     = 'member_freezes'
        verbose_name = _('Member Freeze')

    def __str__(self):
        return f"Freeze: {self.membership.member.full_name} ({self.start_date} → {self.end_date})"

    @property
    def freeze_days(self):
        return (self.end_date - self.start_date).days


class Attendance(models.Model):
    """
    Records each gym check-in/check-out.
    """

    class CheckInMethod(models.TextChoices):
        MANUAL  = 'MANUAL',  _('Manual (Staff)')
        QR_CODE = 'QR_CODE', _('QR Code')
        RFID    = 'RFID',    _('RFID Card')
        APP     = 'APP',     _('Mobile App')

    id         = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    member     = models.ForeignKey(Member, on_delete=models.CASCADE, related_name='attendance_records')
    branch     = models.ForeignKey('gyms.Branch', on_delete=models.SET_NULL, null=True, blank=True)

    check_in_at  = models.DateTimeField(default=timezone.now, db_index=True)
    check_out_at = models.DateTimeField(null=True, blank=True)
    method       = models.CharField(max_length=20, choices=CheckInMethod.choices, default=CheckInMethod.MANUAL)
    notes        = models.TextField(blank=True)

    recorded_by = models.ForeignKey('core.User', on_delete=models.SET_NULL, null=True, blank=True)

    class Meta:
        app_label    = 'members'
        db_table     = 'attendance'
        ordering     = ['-check_in_at']
        verbose_name = _('Attendance Record')
        indexes = [
            models.Index(fields=['check_in_at']),
            models.Index(fields=['member', 'check_in_at']),
        ]

    def __str__(self):
        return f"{self.member.full_name} checked in at {self.check_in_at}"

    @property
    def duration_minutes(self):
        if self.check_out_at:
            return int((self.check_out_at - self.check_in_at).total_seconds() / 60)
        return None
