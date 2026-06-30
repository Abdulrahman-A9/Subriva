"""Tenants URL patterns"""
from django.urls import path
from . import views

urlpatterns = [
    # Public
    path('register/', views.TenantRegisterView.as_view(), name='tenant-register'),
    path('plans/', views.PlanListView.as_view(), name='plan-list'),

    # Tenant Admin (own tenant)
    path('me/', views.MyTenantView.as_view(), name='my-tenant'),
    path('me/settings/', views.TenantSettingsUpdateView.as_view(), name='tenant-settings'),

    # Platform Admin
    path('', views.TenantListView.as_view(), name='tenant-list'),
    path('<uuid:id>/', views.TenantDetailView.as_view(), name='tenant-detail'),
    path('<uuid:id>/suspend/', views.TenantSuspendView.as_view(), name='tenant-suspend'),
    path('<uuid:id>/activate/', views.TenantActivateView.as_view(), name='tenant-activate'),
]
