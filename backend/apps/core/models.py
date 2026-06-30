"""
apps/core/models.py

Models in the SHARED (public) schema:
  - User          — custom auth user (no tenant FK — schema isolation IS the tenant boundary)
  - AuditLog      — immutable forensic log (per-schema, replicated in each tenant schema too)
  - Notification  — per-user notifications
  - DeviceSession — tracks login devices for security management

User lives in the public schema but each tenant schema has its own users
because django-tenants copies TENANT_APPS migrations into each schema.

Wait — actually User is in SHARED_APPS (apps.core) so it lives in PUBLIC schema.
Users are GLOBAL and reference the current schema via connection.schema_name context.
This is the correct django-tenants pattern.
"""

import uuid
from django.db import models
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.utils import timezone
from encrypted_model_fields.fields import EncryptedCharField


# ??? User Manager ?????????????????????????????????????????????????????????????

class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra):
        if not email:
            raise ValueError('Email is required')
        email = self.normalize_email(email)
        user = self.model(email=email, **extra)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password, **extra):
        extra.setdefault('is_staff', True)
        extra.setdefault('is_superuser', True)
        extra.setdefault('role', User.Role.PLATFORM_ADMIN)
        return self.create_user(email, password, **extra)


# ??? User ?????????????????????????????????????????????????????????????????????

class User(AbstractBaseUser, PermissionsMixin):
    class Role(models.TextChoices):
        PLATFORM_ADMIN = 'PLATFORM_ADMIN', 'Platform Admin'   # You
        TENANT_ADMIN   = 'TENANT_ADMIN',   'Tenant Admin'     # Company owner
        TENANT_STAFF   = 'TENANT_STAFF',   'Staff'            # Employee
        TENANT_MEMBER  = 'TENANT_MEMBER',  'Member'           # End customer

    id         = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email      = models.EmailField(unique=True)
    first_name = models.CharField(max_length=100, blank=True, default='')
    last_name  = models.CharField(max_length=100, blank=True, default='')
    phone      = EncryptedCharField(max_length=30, blank=True, default='')

    role = models.CharField(max_length=20, choices=Role.choices, default=Role.TENANT_MEMBER)

    # 2FA
    totp_secret         = EncryptedCharField(max_length=64, blank=True, default='')
    is_2fa_enabled      = models.BooleanField(default=False)

    # Account state
    is_active    = models.BooleanField(default=True)
    is_staff     = models.BooleanField(default=False)  # Django admin access
    is_verified  = models.BooleanField(default=False)  # email verified

    # Activity tracking
    last_seen_at = models.DateTimeField(null=True, blank=True)
    created_at   = models.DateTimeField(auto_now_add=True)
    updated_at   = models.DateTimeField(auto_now=True)

    objects = UserManager()

    USERNAME_FIELD  = 'email'
    REQUIRED_FIELDS = ['first_name', 'last_name']

    class Meta:
        app_label = 'core'
        indexes = [
            models.Index(fields=['email']),
            models.Index(fields=['role']),
        ]

    @property
    def full_name(self):
        return f'{self.first_name} {self.last_name}'.strip() or self.email

    def __str__(self):
        return f'{self.full_name} <{self.email}>'


# ??? Device Session ???????????????????????????????????????????????????????????

class DeviceSession(models.Model):
    """
    Tracks each login device/browser. Users can revoke specific sessions.
    Stored in PUBLIC schema — cross-tenant safe because user is also public.
    """
    class DeviceType(models.TextChoices):
        DESKTOP = 'DESKTOP', 'Desktop'
        MOBILE  = 'MOBILE',  'Mobile'
        TABLET  = 'TABLET',  'Tablet'
        UNKNOWN = 'UNKNOWN', 'Unknown'

    id          = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user        = models.ForeignKey(User, on_delete=models.CASCADE, related_name='device_sessions')
    jti         = models.CharField(max_length=64, unique=True, db_index=True)  # JWT ID for blacklisting
    schema_name = models.CharField(max_length=100, blank=True, default='')     # tenant schema at login time

    # Device fingerprint
    device_type = models.CharField(max_length=20, choices=DeviceType.choices, default=DeviceType.UNKNOWN)
    device_name = models.CharField(max_length=200, blank=True, default='')
    browser     = models.CharField(max_length=100, blank=True, default='')
    os          = models.CharField(max_length=100, blank=True, default='')

    # Network (encrypted for privacy)
    ip_address = EncryptedCharField(max_length=45, blank=True, default='')
    user_agent = models.TextField(blank=True, default='')

    # State
    is_active    = models.BooleanField(default=True)
    last_seen_at = models.DateTimeField(default=timezone.now)
    expires_at   = models.DateTimeField(null=True, blank=True)
    created_at   = models.DateTimeField(auto_now_add=True)

    # Revocation
    revoked_at     = models.DateTimeField(null=True, blank=True)
    revoked_reason = models.CharField(max_length=100, blank=True, default='')

    class Meta:
        app_label = 'core'
        ordering = ['-last_seen_at']
        indexes = [
            models.Index(fields=['user', 'is_active']),
            models.Index(fields=['jti']),
        ]

    def __str__(self):
        return f'{self.user.email} — {self.device_name or self.device_type}'


# ??? Audit Log ????????????????????????????????????????????????????????????????

class AuditLog(models.Model):
    """
    Immutable forensic log. Once created, cannot be modified or deleted.
    Created in both public and tenant schemas for full coverage.
    """
    class Action(models.TextChoices):
        LOGIN           = 'LOGIN',           'Login'
        LOGOUT          = 'LOGOUT',          'Logout'
        LOGIN_FAILED    = 'LOGIN_FAILED',    'Login Failed'
        LOGIN_2FA       = 'LOGIN_2FA',       'Login 2FA Verified'
        SESSION_REVOKED = 'SESSION_REVOKED', 'Session Revoked'
        PASSWORD_CHANGE = 'PASSWORD_CHANGE', 'Password Changed'
        TOTP_ENABLED    = 'TOTP_ENABLED',    '2FA Enabled'
        TOTP_DISABLED   = 'TOTP_DISABLED',   '2FA Disabled'
        TENANT_CREATED  = 'TENANT_CREATED',  'Tenant Created'
        TENANT_SUSPENDED= 'TENANT_SUSPENDED','Tenant Suspended'
        ADMIN_ACCESS    = 'ADMIN_ACCESS',    'Admin Emergency Access'
        DATA_EXPORT     = 'DATA_EXPORT',     'Data Exported'
        PERMISSION_DENIED='PERMISSION_DENIED','Permission Denied'
        RECORD_CREATED  = 'RECORD_CREATED',  'Record Created'
        RECORD_UPDATED  = 'RECORD_UPDATED',  'Record Updated'
        RECORD_DELETED  = 'RECORD_DELETED',  'Record Deleted'
        PAYMENT_RECEIVED= 'PAYMENT_RECEIVED','Payment Received'
        SUBSCRIPTION_CHANGED='SUBSCRIPTION_CHANGED','Subscription Changed'

    id          = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user        = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    user_email  = models.EmailField(blank=True, default='')  # snapshot in case user is deleted
    schema_name = models.CharField(max_length=100, blank=True, default='')

    action      = models.CharField(max_length=30, choices=Action.choices)
    resource    = models.CharField(max_length=100, blank=True, default='')
    resource_id = models.CharField(max_length=100, blank=True, default='')

    ip_address  = EncryptedCharField(max_length=45, blank=True, default='')
    user_agent  = models.TextField(blank=True, default='')
    extra_data  = models.JSONField(default=dict, blank=True)

    created_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        app_label = 'core'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['schema_name', '-created_at']),
            models.Index(fields=['user', '-created_at']),
            models.Index(fields=['action']),
        ]

    def save(self, *args, **kwargs):
        if not self._state.adding:
            raise PermissionError('AuditLog records are immutable.')
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        raise PermissionError('AuditLog records cannot be deleted.')

    def __str__(self):
        return f'[{self.schema_name}] {self.action} by {self.user_email}'


# ??? Notification ?????????????????????????????????????????????????????????????

class Notification(models.Model):
    class Type(models.TextChoices):
        INFO       = 'INFO',       'Info'
        SUCCESS    = 'SUCCESS',    'Success'
        WARNING    = 'WARNING',    'Warning'
        ALERT      = 'ALERT',      'Alert'
        BILLING    = 'BILLING',    'Billing'
        SECURITY   = 'SECURITY',   'Security'
        SYSTEM     = 'SYSTEM',     'System'

    id          = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user        = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notifications')
    schema_name = models.CharField(max_length=100, blank=True, default='')

    notification_type = models.CharField(max_length=20, choices=Type.choices, default=Type.INFO)
    title   = models.CharField(max_length=255)
    message = models.TextField()

    action_url = models.CharField(max_length=500, blank=True, null=True)
    metadata   = models.JSONField(default=dict, blank=True)
    is_read    = models.BooleanField(default=False)
    read_at    = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        app_label = 'core'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', 'is_read']),
        ]

    def mark_as_read(self):
        self.is_read = True
        self.read_at = timezone.now()
        self.save(update_fields=['is_read', 'read_at'])

