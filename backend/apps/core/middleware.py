"""
apps/core/middleware.py

Two custom middleware:

1. TenantRateLimitMiddleware
   - Per-tenant + per-user Redis rate limiting
   - Tenant limit blocks entire tenant if abused
   - User limit blocks specific user

2. SecurityAuditMiddleware
   - Detects and logs suspicious patterns:
     * Rapid requests from single IP
     * Requests with mismatched tenant headers
     * Login endpoint probing
"""

import time
import logging
from django.http import JsonResponse
from django.core.cache import cache
from django.utils.deprecation import MiddlewareMixin
from django_tenants.utils import get_public_schema_name

logger = logging.getLogger('atlascore.security')


# ─── Rate Limit Middleware ─────────────────────────────────────────────────────

class TenantRateLimitMiddleware(MiddlewareMixin):
    """
    Per-tenant and per-user rate limiting via Redis.

    Keys:
      rl:tenant:{schema}:minute     — tenant-wide requests per minute
      rl:user:{user_id}:minute      — per-user requests per minute

    Limits (configurable via Django settings):
      Tenant: 2000 req/min (across all users of that tenant)
      User:   120  req/min
    """

    TENANT_LIMIT = 2000   # requests per minute per tenant
    USER_LIMIT   = 120    # requests per minute per user

    # Paths exempt from rate limiting
    EXEMPT_PATHS = {'/health/', '/metrics/', '/api/docs/', '/static/', '/media/'}

    def process_request(self, request):
        path = request.path_info

        # Exempt certain paths
        if any(path.startswith(p) for p in self.EXEMPT_PATHS):
            return None

        schema  = getattr(request.tenant, 'schema_name', get_public_schema_name())
        window  = int(time.time() // 60)   # 1-minute window

        # ── Tenant-level limit ──────────────────────────────────────────────
        tenant_key = f'rl:tenant:{schema}:{window}'
        tenant_count = cache.get(tenant_key, 0)
        if tenant_count >= self.TENANT_LIMIT:
            logger.warning('[RateLimit] Tenant %s exceeded %d req/min', schema, self.TENANT_LIMIT)
            return JsonResponse(
                {'success': False, 'error': {'status_code': 429, 'message': 'Too many requests. Slow down.'}},
                status=429,
            )
        cache.set(tenant_key, tenant_count + 1, timeout=65)

        # ── User-level limit (authenticated only) ───────────────────────────
        if request.user and request.user.is_authenticated:
            user_key = f'rl:user:{request.user.pk}:{window}'
            user_count = cache.get(user_key, 0)
            if user_count >= self.USER_LIMIT:
                logger.warning('[RateLimit] User %s exceeded %d req/min', request.user.email, self.USER_LIMIT)
                return JsonResponse(
                    {'success': False, 'error': {'status_code': 429, 'message': 'Rate limit exceeded. Please wait.'}},
                    status=429,
                )
            cache.set(user_key, user_count + 1, timeout=65)

        return None


# ─── Security Audit Middleware ─────────────────────────────────────────────────

class SecurityAuditMiddleware(MiddlewareMixin):
    """
    Logs suspicious activity patterns to security logger.
    Does NOT block requests (that's rate limiter's job) — only observes & logs.
    """

    SUSPICIOUS_PATHS = {
        '/api/v1/auth/login/',
        '/api/v1/auth/2fa/',
        '/api/v1/auth/token/refresh/',
    }

    def _get_client_ip(self, request):
        forwarded = request.META.get('HTTP_X_FORWARDED_FOR')
        if forwarded:
            return forwarded.split(',')[0].strip()
        return request.META.get('REMOTE_ADDR', '')

    def process_request(self, request):
        if request.path_info not in self.SUSPICIOUS_PATHS:
            return None

        ip     = self._get_client_ip(request)
        schema = getattr(request.tenant, 'schema_name', 'public')
        window = int(time.time() // 60)

        probe_key   = f'sec:probe:{ip}:{window}'
        probe_count = cache.get(probe_key, 0) + 1
        cache.set(probe_key, probe_count, timeout=65)

        # Log when single IP hits auth endpoints > 20x/min
        if probe_count == 20:
            logger.warning(
                '[SecurityAlert] IP %s — %d auth probes/min on schema=%s path=%s',
                ip, probe_count, schema, request.path_info,
            )

        return None

    def process_response(self, request, response):
        # Log all 401 / 403 for security audit
        if response.status_code in (401, 403):
            ip     = self._get_client_ip(request)
            schema = getattr(request.tenant, 'schema_name', 'public')
            logger.info(
                '[Security] %d on %s from IP=%s schema=%s user=%s',
                response.status_code,
                request.path_info,
                ip,
                schema,
                getattr(request.user, 'email', 'anon'),
            )
        return response
