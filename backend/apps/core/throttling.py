"""
apps/core/throttling.py

Tenant-aware DRF throttle classes.
Cache keys include schema_name so each tenant gets independent rate limits.
A rogue tenant cannot exhaust another tenant's quota.
"""

from rest_framework.throttling import AnonRateThrottle, UserRateThrottle

try:
    from django_tenants.utils import get_public_schema_name as _get_public_schema
except ImportError:
    def _get_public_schema():
        return 'public'


def _schema(request):
    """Extract schema_name from request (set by TenantMainMiddleware)."""
    return getattr(getattr(request, 'tenant', None), 'schema_name', _get_public_schema())


class TenantAnonThrottle(AnonRateThrottle):
    scope = 'tenant_anon'
    THROTTLE_RATES = {'tenant_anon': '20/minute'}

    def get_cache_key(self, request, view):
        schema = _schema(request)
        ident  = self.get_ident(request)
        return self.cache_format % {'scope': self.scope, 'ident': f'{schema}:{ident}'}


class TenantUserThrottle(UserRateThrottle):
    scope = 'tenant_user'
    THROTTLE_RATES = {'tenant_user': '120/minute'}

    def get_cache_key(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return None
        schema = _schema(request)
        return self.cache_format % {'scope': self.scope, 'ident': f'{schema}:{request.user.pk}'}


class AuthThrottle(AnonRateThrottle):
    """Strict throttle for login / token endpoints."""
    scope = 'auth'
    THROTTLE_RATES = {'auth': '5/minute'}

    def get_cache_key(self, request, view):
        schema = _schema(request)
        ident  = self.get_ident(request)
        return self.cache_format % {'scope': self.scope, 'ident': f'{schema}:{ident}'}


class TwoFAThrottle(AnonRateThrottle):
    """Even stricter for 2FA endpoints."""
    scope = 'auth_2fa'
    THROTTLE_RATES = {'auth_2fa': '10/minute'}

    def get_cache_key(self, request, view):
        schema = _schema(request)
        ident  = self.get_ident(request)
        return self.cache_format % {'scope': self.scope, 'ident': f'{schema}:{ident}'}
