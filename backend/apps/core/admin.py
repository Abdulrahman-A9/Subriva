"""
Core admin — django-tenants compatible
All field names match the rebuilt models in core/models.py
"""
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.utils.translation import gettext_lazy as _
from .models import User, AuditLog, Notification, DeviceSession


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    ordering     = ['-created_at']
    list_display = ['email', 'first_name', 'last_name', 'role', 'is_active', 'is_2fa_enabled', 'created_at']
    list_filter  = ['role', 'is_active', 'is_verified', 'is_2fa_enabled']
    search_fields = ['email', 'first_name', 'last_name']
    readonly_fields = ['id', 'created_at', 'updated_at', 'last_seen_at']

    fieldsets = (
        (None,              {'fields': ('id', 'email', 'password')}),
        (_('Personal Info'), {'fields': ('first_name', 'last_name', 'phone')}),
        (_('Role'),          {'fields': ('role',)}),
        (_('Security'),      {'fields': ('is_verified', 'is_2fa_enabled')}),
        (_('Status'),        {'fields': ('is_active', 'is_staff', 'is_superuser')}),
        (_('Timestamps'),    {'fields': ('created_at', 'updated_at', 'last_seen_at')}),
    )

    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('email', 'first_name', 'last_name', 'password1', 'password2', 'role'),
        }),
    )


@admin.register(DeviceSession)
class DeviceSessionAdmin(admin.ModelAdmin):
    list_display  = ['user', 'device_type', 'browser', 'os', 'schema_name', 'is_active', 'created_at']
    list_filter   = ['device_type', 'is_active']
    search_fields = ['user__email', 'device_name', 'browser']
    readonly_fields = [f.name for f in DeviceSession._meta.fields]

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False


@admin.register(AuditLog)
class AuditLogAdmin(admin.ModelAdmin):
    list_display  = ['action', 'resource', 'resource_id', 'user_email', 'schema_name', 'created_at']
    list_filter   = ['action', 'schema_name']
    search_fields = ['user_email', 'resource', 'resource_id']
    readonly_fields = [f.name for f in AuditLog._meta.fields]

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display  = ['notification_type', 'title', 'user', 'schema_name', 'is_read', 'created_at']
    list_filter   = ['notification_type', 'is_read']
    search_fields = ['user__email', 'title', 'message']
    readonly_fields = ['id', 'created_at', 'read_at']
