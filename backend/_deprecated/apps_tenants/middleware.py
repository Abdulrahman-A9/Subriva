"""
AtlasCore — Tenant Isolation Middleware

Resolves the tenant from each request (subdomain or custom domain),
injects it into `request.tenant`, and enforces access boundaries.

This middleware runs on EVERY request.
"""
import logging
from django.http import JsonResponse
from django.conf import settings

logger = logging.getLogger('atlascore')


class TenantMiddleware:
    """
    1. Extract tenant identifier from Host header (subdomain or custom domain)
    2. Load Tenant from DB (cached in Redis)
    3. Inject into request object
    4. Block suspended/cancelled tenants
    """

    PLATFORM_DOMAIN = getattr(settings, 'PLATFORM_DOMAIN', 'yourplatform.com')

    # Paths that don't require a valid tenant
    EXEMPT_PATHS = [
        '/admin/',
        '/api/v1/auth/register/',
        '/api/v1/auth/login/',
        '/api/v1/auth/token/refresh/',
        '/api/schema/',
        '/api/docs/',
        '/api/redoc/',
        '/health/',
    ]

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        # Skip tenant resolution for exempt paths
        if any(request.path.startswith(p) for p in self.EXEMPT_PATHS):
            request.tenant = None
            return self.get_response(request)

        tenant = self._resolve_tenant(request)

        if tenant is None:
            # Could be a platform-level API call — let views handle auth
            request.tenant = None
            return self.get_response(request)

        # Block inactive tenants
        if not tenant.is_active:
            return JsonResponse(
                {
                    'success': False,
                    'error': {
                        'status_code': 403,
                        'message': f"This account is {tenant.status.lower()}. Please contact support.",
                        'details': {'tenant_status': tenant.status},
                    }
                },
                status=403,
            )

        request.tenant = tenant
        return self.get_response(request)

    def _resolve_tenant(self, request):
        """
        Resolution order:
        1. Custom domain (app.gymname.com)
        2. Subdomain (gymname.ourplatform.com)
        3. X-Tenant-Slug header (for mobile apps / Postman testing)
        """
        from django.core.cache import cache
        from .models import Tenant

        host = request.get_host().split(':')[0].lower()

        # ── 1. X-Tenant-Slug header (API clients / mobile) ────────────────────
        slug_header = request.headers.get('X-Tenant-Slug', '').strip().lower()
        if slug_header:
            return self._get_tenant_by_slug(slug_header, cache, Tenant)

        # ── 2. Subdomain ───────────────────────────────────────────────────────
        platform_domain = self.PLATFORM_DOMAIN.lower()
        if host.endswith(f'.{platform_domain}'):
            slug = host.replace(f'.{platform_domain}', '')
            if slug and slug != 'www' and slug != 'api':
                return self._get_tenant_by_slug(slug, cache, Tenant)

        # ── 3. Custom domain ───────────────────────────────────────────────────
        if host not in (platform_domain, f'www.{platform_domain}', 'localhost', '127.0.0.1'):
            return self._get_tenant_by_domain(host, cache, Tenant)

        return None

    def _get_tenant_by_slug(self, slug, cache, Tenant):
        cache_key = f'tenant:slug:{slug}'
        tenant = cache.get(cache_key)
        if tenant is None:
            try:
                tenant = Tenant.objects.select_related('plan', 'settings').get(slug=slug)
                cache.set(cache_key, tenant, timeout=300)  # 5 min cache
            except Tenant.DoesNotExist:
                return None
        return tenant

    def _get_tenant_by_domain(self, domain, cache, Tenant):
        cache_key = f'tenant:domain:{domain}'
        tenant = cache.get(cache_key)
        if tenant is None:
            try:
                tenant = Tenant.objects.select_related('plan', 'settings').get(
                    custom_domain=domain, domain_verified=True
                )
                cache.set(cache_key, tenant, timeout=300)
            except Tenant.DoesNotExist:
                return None
        return tenant
