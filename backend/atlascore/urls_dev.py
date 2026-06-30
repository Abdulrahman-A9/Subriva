"""
atlascore/urls_dev.py

Development URL configuration — combines public + tenant routes in one place.
Allows testing ALL APIs at localhost:8000 without multi-schema setup.
"""

from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from drf_spectacular.views import SpectacularAPIView, SpectacularRedocView, SpectacularSwaggerView

urlpatterns = [
    # Django admin
    path('admin/', admin.site.urls),

    # ── Auth ────────────────────────────────────────────────
    path('api/v1/auth/',          include('apps.authentication.urls')),

    # ── Gym management ───────────────────────────────────────
    path('api/v1/gyms/',          include('apps.gyms.urls')),

    # ── Members & attendance ─────────────────────────────────
    path('api/v1/members/',       include('apps.members.urls')),

    # ── Billing ──────────────────────────────────────────────
    path('api/v1/billing/',       include('apps.billing.urls')),

    # ── Reports ──────────────────────────────────────────────
    path('api/v1/reports/',       include('apps.reports.urls')),

    # ── Notifications ────────────────────────────────────────
    path('api/v1/notifications/', include('apps.notifications.urls')),

    # ── Training Sessions ────────────────────────────────────
    path('api/v1/sessions/',      include('apps.sessions.urls')),

    # ── Gym Classes & Bookings ───────────────────────────────
    path('api/v1/classes/',       include('apps.classes.urls')),

    # ── Fitness Measurements ─────────────────────────────────
    path('api/v1/fitness/',       include('apps.fitness.urls')),

    # ── Digital Contracts ────────────────────────────────────
    path('api/v1/contracts/',     include('apps.contracts.urls')),

    # ── Point of Sale ────────────────────────────────────────
    path('api/v1/pos/',           include('apps.pos.urls')),

    # ── Chat (REST API for rooms + messages) ───────────────────
    path('api/v1/chat/',          include('apps.chat.urls')),

    # ── Health check ─────────────────────────────────────────
    path('health/', include('apps.core.health_urls')),

    # ── OpenAPI / Swagger ────────────────────────────────────
    path('api/schema/',           SpectacularAPIView.as_view(),  name='schema'),
    path('api/docs/',             SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    path('api/redoc/',            SpectacularRedocView.as_view(url_name='schema'),   name='redoc'),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
