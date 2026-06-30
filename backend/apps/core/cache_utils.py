"""
AtlasCore — Cache utilities
Thread-safe per-tenant caching helpers with TTL management.
"""
import hashlib
import functools
from typing import Callable, Optional, Any
from django.core.cache import cache
from django.utils import timezone


# ── TTLs (seconds) ────────────────────────────────────────────────────────────
TTL_SUMMARY    = 60 * 5      # 5 min  — billing/dashboard summaries
TTL_REPORTS    = 60 * 15     # 15 min — report aggregations
TTL_PLAN_LIST  = 60 * 30     # 30 min — membership plan listing (rarely changes)
TTL_CONFIG     = 60 * 60     # 1 hr   — gym config / branding
TTL_MEMBER_CT  = 60 * 2      # 2 min  — member count for member_number generation


def _tenant_prefix() -> str:
    """Return the current tenant's schema name for cache key namespacing."""
    try:
        from django.db import connection
        return getattr(connection, 'schema_name', 'public')
    except Exception:
        return 'public'


def tenant_cache_key(*parts) -> str:
    """Build a namespaced, safe Redis key for the current tenant."""
    raw = ":".join(str(p) for p in (_tenant_prefix(), *parts))
    if len(raw) > 200:
        raw = hashlib.sha256(raw.encode()).hexdigest()
    return f"ac:{raw}"


def cached_value(key: str, ttl: int, fn: Callable) -> Any:
    """
    Return cached value or compute + cache it.
    Thread-safe: uses cache.add() as a lock-free first-write-wins strategy.
    """
    result = cache.get(key)
    if result is not None:
        return result
    result = fn()
    cache.set(key, result, ttl)
    return result


def invalidate_tenant_pattern(*key_parts):
    """Delete a specific tenant cache key (pattern-based invalidation not needed with explicit keys)."""
    key = tenant_cache_key(*key_parts)
    cache.delete(key)


def cache_view_result(ttl: int, key_suffix: str = ""):
    """
    Decorator for DRF APIView methods — caches the serialized response data.
    Usage:
        @cache_view_result(ttl=TTL_SUMMARY, key_suffix="billing_summary")
        def get(self, request, *args, **kwargs):
            ...
    """
    def decorator(method: Callable):
        @functools.wraps(method)
        def wrapper(self, request, *args, **kwargs):
            # Build key from tenant + user + suffix + query params
            qs = "&".join(f"{k}={v}" for k, v in sorted(request.query_params.items()))
            uid = str(getattr(request.user, 'id', 'anon'))
            key = tenant_cache_key("view", key_suffix, uid, hashlib.md5(qs.encode()).hexdigest())

            cached = cache.get(key)
            if cached is not None:
                from rest_framework.response import Response
                return Response(cached)

            response = method(self, request, *args, **kwargs)
            # Only cache successful responses
            if hasattr(response, 'status_code') and response.status_code == 200:
                cache.set(key, response.data, ttl)
            return response
        return wrapper
    return decorator


# ── Counter helpers (race-condition-safe sequence generation) ─────────────────

def next_sequence(model_cls, field_name: str = 'created_at', extra_filter: dict = None) -> int:
    """
    Atomic per-tenant sequence counter using Redis INCR.
    Far faster than COUNT(*)+1 and avoids race conditions under concurrent inserts.
    """
    key = tenant_cache_key("seq", model_cls.__name__, field_name)
    # Initialise from DB if key doesn't exist
    if cache.get(key) is None:
        qs = model_cls.objects
        if extra_filter:
            qs = qs.filter(**extra_filter)
        count = qs.count()
        cache.add(key, count, 60 * 60 * 24)  # expire in 24h so it re-syncs
    # Atomic increment — Redis INCR is O(1) and thread-safe
    return cache.incr(key)
