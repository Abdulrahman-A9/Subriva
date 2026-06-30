"""
Tenants Views
"""
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny
from django.utils.text import slugify
from django.utils import timezone
from datetime import timedelta

from apps.core.permissions import IsPlatformAdmin, IsTenantAdmin
from .models import Tenant, TenantSettings, TenantSubscription, Plan
from .serializers import (
    TenantSerializer, TenantCreateSerializer,
    TenantSettingsSerializer, PlanSerializer,
    TenantSubscriptionSerializer,
)


# ─── Platform Admin Views ─────────────────────────────────────────────────────

class TenantListView(generics.ListAPIView):
    """Platform Admin: list all tenants"""
    permission_classes = [IsPlatformAdmin]
    serializer_class = TenantSerializer
    filterset_fields = ['status', 'industry', 'plan']
    search_fields = ['name', 'owner_email', 'slug']
    ordering_fields = ['created_at', 'name', 'status']

    def get_queryset(self):
        return Tenant.objects.select_related('plan', 'settings').all()


class TenantDetailView(generics.RetrieveUpdateAPIView):
    """Platform Admin: view or update a tenant"""
    permission_classes = [IsPlatformAdmin]
    serializer_class = TenantSerializer
    queryset = Tenant.objects.select_related('plan', 'settings').all()
    lookup_field = 'id'


class TenantSuspendView(APIView):
    """Platform Admin: suspend a tenant"""
    permission_classes = [IsPlatformAdmin]

    def post(self, request, id):
        tenant = Tenant.objects.get(id=id)
        tenant.suspend()

        from apps.core.models import AuditLog
        AuditLog.objects.create(
            user=request.user, tenant=tenant,
            action=AuditLog.Action.SUSPEND,
            model_name='Tenant', object_id=str(tenant.id),
            description=f"Tenant {tenant.name} suspended by platform admin",
            ip_address=request.META.get('REMOTE_ADDR'),
        )
        return Response({'message': f"{tenant.name} has been suspended."})


class TenantActivateView(APIView):
    """Platform Admin: activate / unsuspend a tenant"""
    permission_classes = [IsPlatformAdmin]

    def post(self, request, id):
        tenant = Tenant.objects.get(id=id)
        tenant.activate()
        return Response({'message': f"{tenant.name} has been activated."})


# ─── Public Signup ────────────────────────────────────────────────────────────

class TenantRegisterView(APIView):
    """
    Public endpoint: new gym signs up.
    Creates tenant + default settings + trial subscription + admin user.
    """
    permission_classes = [AllowAny]
    throttle_scope = 'auth'

    def post(self, request):
        serializer = TenantCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        # Generate unique slug
        base_slug = slugify(data['name'])
        slug = base_slug
        counter = 1
        while Tenant.objects.filter(slug=slug).exists():
            slug = f"{base_slug}-{counter}"
            counter += 1

        # Create tenant
        tenant = Tenant.objects.create(
            **data,
            slug=slug,
            schema_name=f"tenant_{slug.replace('-', '_')}",
            status=Tenant.Status.TRIAL,
            trial_ends_at=timezone.now() + timedelta(days=14),
        )

        # Create default settings
        TenantSettings.objects.create(tenant=tenant)

        # Create trial subscription
        plan = data.get('plan') or Plan.objects.filter(is_active=True, is_public=True).order_by('price_monthly').first()
        now = timezone.now()
        TenantSubscription.objects.create(
            tenant=tenant, plan=plan,
            status=TenantSubscription.Status.TRIALING,
            billing_cycle=TenantSubscription.BillingCycle.MONTHLY,
            current_period_start=now,
            current_period_end=now + timedelta(days=14),
            trial_end=now + timedelta(days=14),
        )

        # Create tenant admin user
        from apps.core.models import User
        admin_password = request.data.get('password', '')
        admin_user = User.objects.create_user(
            email=data['owner_email'],
            first_name=data['owner_name'].split(' ')[0],
            last_name=' '.join(data['owner_name'].split(' ')[1:]) or '',
            password=admin_password,
            role=User.Role.TENANT_ADMIN,
            tenant=tenant,
            email_verified=False,
        )

        # TODO: Send onboarding email via Celery task

        return Response(
            {
                'message': 'Account created successfully. Welcome to your 14-day free trial!',
                'tenant': {
                    'id': str(tenant.id),
                    'name': tenant.name,
                    'slug': tenant.slug,
                    'subdomain': f"{tenant.slug}.{request.get_host()}",
                    'trial_ends_at': tenant.trial_ends_at,
                },
                'user': {
                    'id': str(admin_user.id),
                    'email': admin_user.email,
                },
            },
            status=status.HTTP_201_CREATED,
        )


# ─── Tenant Admin Views ───────────────────────────────────────────────────────

class MyTenantView(generics.RetrieveAPIView):
    """Tenant Admin: view their own tenant info"""
    permission_classes = [IsTenantAdmin]
    serializer_class = TenantSerializer

    def get_object(self):
        return self.request.tenant


class TenantSettingsUpdateView(generics.RetrieveUpdateAPIView):
    """Tenant Admin: update white-label settings"""
    permission_classes = [IsTenantAdmin]
    serializer_class = TenantSettingsSerializer

    def get_object(self):
        settings, _ = TenantSettings.objects.get_or_create(tenant=self.request.tenant)
        return settings


# ─── Plans (Public) ───────────────────────────────────────────────────────────

class PlanListView(generics.ListAPIView):
    """Public: list available plans for the pricing page"""
    permission_classes = [AllowAny]
    serializer_class = PlanSerializer

    def get_queryset(self):
        return Plan.objects.filter(is_active=True, is_public=True).order_by('sort_order')
