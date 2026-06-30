"""
Core permissions — reusable across all apps (django-tenants edition)

With schema-per-tenant architecture, the Django ORM is ALREADY scoped to
the current tenant's schema by TenantMainMiddleware.  We no longer check
`user.tenant == some_tenant_obj`.  Instead:

  • `request.tenant`   — set by TenantMainMiddleware, the current Tenant instance
  • `connection.tenant` — same object, accessible from model layer

Object-level "same tenant" checks are NO LONGER NEEDED for normal CRUD
because a user physically cannot query another tenant's schema — the
search_path is locked.  The permission classes below guard role-level access.
"""
from rest_framework.permissions import BasePermission, SAFE_METHODS


class IsPlatformAdmin(BasePermission):
    """Platform admin only (AtlasCore product team). Lives in public schema."""
    message = "Access restricted to platform administrators."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == 'PLATFORM_ADMIN'
        )


class IsTenantAdmin(BasePermission):
    """Tenant admin (gym owner). Operates inside a tenant schema."""
    message = "Access restricted to tenant administrators."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == 'TENANT_ADMIN'
        )


class IsTenantAdminOrStaff(BasePermission):
    """Tenant admin OR staff member. Platform admin also passes (superaccess)."""
    message = "Access restricted to tenant staff members."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role in ('TENANT_ADMIN', 'TENANT_STAFF', 'PLATFORM_ADMIN')
        )


class IsTenantAdminOrReadOnly(BasePermission):
    """Read-only for any authenticated user; write requires TENANT_ADMIN."""
    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return False
        if request.method in SAFE_METHODS:
            return True
        return request.user.role == 'TENANT_ADMIN'


class IsSameTenant(BasePermission):
    """
    Object-level: schema-per-tenant provides full isolation, so this
    permission always returns True for authenticated users (they can't
    even reach another tenant's objects).

    Kept for API consistency — some views declare it explicitly.
    Platform admins using schema_context() must be careful not to
    expose raw object access to end users.
    """
    message = "You do not have permission to access this resource."

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated)

    def has_object_permission(self, request, view, obj):
        # Schema isolation guarantees this object belongs to the current tenant.
        return bool(request.user and request.user.is_authenticated)
