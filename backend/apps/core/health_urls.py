"""
apps/core/health_urls.py — Simple health check endpoint
Used by Kubernetes liveness/readiness probes and load balancers.
"""
from django.urls import path
from django.http import JsonResponse
from django.db import connection


def health(request):
    try:
        connection.ensure_connection()
        db_ok = True
    except Exception:
        db_ok = False
    status_code = 200 if db_ok else 503
    return JsonResponse({'status': 'ok' if db_ok else 'degraded', 'db': db_ok}, status=status_code)


urlpatterns = [
    path('', health, name='health'),
]
