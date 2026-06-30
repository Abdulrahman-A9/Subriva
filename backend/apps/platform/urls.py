from django.urls import path
from . import views

app_name = 'platform'

urlpatterns = [
    # ── Plans (public — shown on pricing page) ──────────────────────────────
    path('plans/',                    views.PlanListView.as_view(),          name='plan-list'),

    # ── Tenant Self-Registration (public signup) ─────────────────────────────
    path('register/',                 views.TenantRegisterView.as_view(),    name='tenant-register'),

    # ── My Tenant (tenant admin only) ────────────────────────────────────────
    path('me/',                       views.MyTenantView.as_view(),          name='tenant-me'),
    path('me/settings/',              views.TenantSettingsUpdateView.as_view(), name='tenant-settings'),
    path('me/domains/',               views.TenantDomainListView.as_view(),  name='tenant-domains'),
    path('me/domains/<uuid:pk>/',     views.TenantDomainDeleteView.as_view(), name='tenant-domain-delete'),
    path('me/domains/verify/',        views.TenantDomainVerifyView.as_view(), name='tenant-domain-verify'),

    # ── Platform Admin (PLATFORM_ADMIN role required) ────────────────────────
    path('tenants/',                  views.PlatformTenantListView.as_view(),   name='platform-tenants'),
    path('tenants/<uuid:pk>/',        views.PlatformTenantDetailView.as_view(), name='platform-tenant-detail'),
    path('tenants/<uuid:pk>/suspend/',  views.TenantSuspendView.as_view(),  name='tenant-suspend'),
    path('tenants/<uuid:pk>/activate/', views.TenantActivateView.as_view(), name='tenant-activate'),

    # ── Platform Analytics (you only see aggregates — zero tenant business data)
    path('analytics/',                views.PlatformAnalyticsView.as_view(), name='platform-analytics'),
]
