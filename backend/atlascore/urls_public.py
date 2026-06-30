"""
atlascore/urls_public.py

Routes for the PUBLIC schema (platform.yourplatform.com).
Handles:
  - Tenant registration
  - Platform admin APIs
  - Subscription management
  - Prometheus metrics
  - API documentation
"""

from django.contrib import admin
from django.urls import path, include
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from apps.billing.webhooks import stripe_webhook, moyasar_webhook

urlpatterns = [
    # Django admin (platform owner only)
    path('admin/', admin.site.urls),

    # Prometheus metrics (for Grafana)
    path('', include('django_prometheus.urls')),

    # API documentation
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/',   SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),

    # Platform APIs (v1)
    path('api/v1/platform/',       include('apps.platform.urls')),
    path('api/v1/auth/',           include('apps.authentication.urls')),

    # Payment gateway webhooks (unauthenticated, signature-verified)
    path('webhooks/stripe/',   stripe_webhook,  name='stripe-webhook'),
    path('webhooks/moyasar/',  moyasar_webhook, name='moyasar-webhook'),

    # Health check
    path('health/', include('apps.core.health_urls')),
]
