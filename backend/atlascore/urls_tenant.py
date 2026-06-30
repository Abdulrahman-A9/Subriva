"""
atlascore/urls_tenant.py

Routes for ALL TENANT schemas ({slug}.yourplatform.com or custom domains).
These endpoints are completely isolated — each tenant's schema_name determines
which database schema is used for every query.

Platform admin endpoints are NOT accessible here.
"""

from django.urls import path, include

urlpatterns = [
    # Auth (login, logout, 2FA, profile) — available per tenant
    path('api/v1/auth/',        include('apps.authentication.urls')),

    # Gym management
    path('api/v1/gyms/',        include('apps.gyms.urls')),

    # Member & attendance management
    path('api/v1/members/',     include('apps.members.urls')),

    # Billing & invoices
    path('api/v1/billing/',     include('apps.billing.urls')),

    # Notifications
    path('api/v1/notifications/', include('apps.notifications.urls')),

    # Reports & analytics (tenant-scoped)
    path('api/v1/reports/',     include('apps.reports.urls')),

    # File management
    path('api/v1/files/',       include('apps.files.urls')),
]
