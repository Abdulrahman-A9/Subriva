"""Tenants admin"""
from django.contrib import admin
from .models import Tenant, TenantSettings, TenantSubscription, Plan


@admin.register(Plan)
class PlanAdmin(admin.ModelAdmin):
    list_display = ['name', 'price_monthly', 'price_yearly', 'max_members', 'is_active', 'is_public']
    list_filter = ['is_active', 'is_public']
    search_fields = ['name', 'slug']
    prepopulated_fields = {'slug': ('name',)}


class TenantSettingsInline(admin.StackedInline):
    model = TenantSettings
    extra = 0


class TenantSubscriptionInline(admin.TabularInline):
    model = TenantSubscription
    extra = 0
    readonly_fields = ['created_at', 'updated_at']


@admin.register(Tenant)
class TenantAdmin(admin.ModelAdmin):
    list_display = ['name', 'slug', 'owner_email', 'industry', 'status', 'plan', 'created_at']
    list_filter = ['status', 'industry', 'plan']
    search_fields = ['name', 'slug', 'owner_email']
    readonly_fields = ['id', 'schema_name', 'created_at', 'updated_at']
    inlines = [TenantSettingsInline, TenantSubscriptionInline]
    actions = ['suspend_tenants', 'activate_tenants']

    def suspend_tenants(self, request, queryset):
        for tenant in queryset:
            tenant.suspend()
        self.message_user(request, f"{queryset.count()} tenants suspended.")
    suspend_tenants.short_description = "Suspend selected tenants"

    def activate_tenants(self, request, queryset):
        for tenant in queryset:
            tenant.activate()
        self.message_user(request, f"{queryset.count()} tenants activated.")
    activate_tenants.short_description = "Activate selected tenants"


@admin.register(TenantSubscription)
class TenantSubscriptionAdmin(admin.ModelAdmin):
    list_display = ['tenant', 'plan', 'status', 'billing_cycle', 'current_period_end', 'amount_paid']
    list_filter = ['status', 'billing_cycle']
    search_fields = ['tenant__name', 'tenant__slug']
    readonly_fields = ['id', 'created_at']
