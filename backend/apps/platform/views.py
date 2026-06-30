"""
apps/platform/views.py

Platform-level API views — live in the public schema.
Users with PLATFORM_ADMIN role can see AGGREGATE stats only.
They CANNOT access any tenant business data.
"""

from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from django.db.models import Count, Sum
from django.utils import timezone
from datetime import timedelta

from apps.core.permissions import IsPlatformAdmin, IsTenantAdmin
from .models import Plan, Tenant, Domain, TenantSubscription
from .serializers import (
    PlanSerializer, TenantSerializer, TenantSettingsSerializer,
    DomainSerializer, TenantRegisterSerializer,
)


class PlanListView(generics.ListAPIView):
    """Public — shown on pricing page. No auth required."""
    permission_classes = [AllowAny]
    serializer_class   = PlanSerializer
    queryset           = Plan.objects.filter(is_active=True).order_by('order', 'price_monthly')


class TenantRegisterView(APIView):
    """
    Public endpoint — creates a new tenant with full schema isolation.
    Rate limited heavily by TenantAnonThrottle.
    """
    permission_classes = [AllowAny]
    throttle_scope     = 'auth'

    def post(self, request):
        serializer = TenantRegisterSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {'success': False, 'error': {'status_code': 400, 'message': 'Validation failed', 'details': serializer.errors}},
                status=400,
            )
        tenant, user = serializer.save()
        return Response({
            'success': True,
            'message': 'Tenant created successfully. Check your email for next steps.',
            'tenant': {
                'id':          str(tenant.id),
                'name':        tenant.name,
                'slug':        tenant.slug,
                'subdomain':   f'{tenant.slug}',
                'trial_ends':  tenant.trial_ends_at,
            },
            'user': {'id': str(user.id), 'email': user.email},
        }, status=201)


class MyTenantView(generics.RetrieveAPIView):
    """Tenant admin sees their own tenant (within their schema context)."""
    permission_classes = [IsAuthenticated, IsTenantAdmin]
    serializer_class   = TenantSerializer

    def get_object(self):
        return request.tenant if hasattr(self.request, 'tenant') else None

    def get(self, request, *args, **kwargs):
        tenant = getattr(request, 'tenant', None)
        if not tenant:
            return Response({'success': False, 'error': {'message': 'No tenant in context'}}, status=400)
        serializer = TenantSerializer(tenant)
        return Response({'success': True, 'data': serializer.data})


class TenantSettingsUpdateView(APIView):
    """Tenant admin updates branding/regional settings."""
    permission_classes = [IsAuthenticated, IsTenantAdmin]

    def patch(self, request):
        tenant = getattr(request, 'tenant', None)
        if not tenant:
            return Response({'success': False, 'error': {'message': 'No tenant in context'}}, status=400)
        serializer = TenantSettingsSerializer(tenant, data=request.data, partial=True)
        if not serializer.is_valid():
            return Response({'success': False, 'error': {'details': serializer.errors}}, status=400)
        serializer.save()
        return Response({'success': True, 'data': serializer.data})


class TenantDomainListView(APIView):
    """Tenant admin — list + add custom domains."""
    permission_classes = [IsAuthenticated, IsTenantAdmin]

    def get(self, request):
        tenant = getattr(request, 'tenant', None)
        domains = Domain.objects.filter(tenant=tenant)
        return Response({'success': True, 'data': DomainSerializer(domains, many=True).data})

    def post(self, request):
        tenant = getattr(request, 'tenant', None)
        domain_str = request.data.get('domain', '').strip().lower()
        if not domain_str:
            return Response({'success': False, 'error': {'message': 'Domain is required'}}, status=400)
        if Domain.objects.filter(domain=domain_str).exists():
            return Response({'success': False, 'error': {'message': 'Domain already registered'}}, status=400)

        import secrets
        domain = Domain.objects.create(
            domain=domain_str,
            tenant=tenant,
            is_primary=False,
            domain_type=Domain.DomainType.CUSTOM_DOMAIN,
            is_verified=False,
            verify_token=secrets.token_hex(32),
        )
        return Response({'success': True, 'data': DomainSerializer(domain).data,
                         'verify_token': domain.verify_token}, status=201)


class TenantDomainDeleteView(APIView):
    permission_classes = [IsAuthenticated, IsTenantAdmin]

    def delete(self, request, pk):
        tenant = getattr(request, 'tenant', None)
        try:
            domain = Domain.objects.get(pk=pk, tenant=tenant)
            if domain.is_primary:
                return Response({'success': False, 'error': {'message': 'Cannot delete primary domain'}}, status=400)
            domain.delete()
            return Response({'success': True}, status=204)
        except Domain.DoesNotExist:
            return Response({'success': False, 'error': {'message': 'Domain not found'}}, status=404)


class TenantDomainVerifyView(APIView):
    """Verify DNS TXT record for custom domain ownership."""
    permission_classes = [IsAuthenticated, IsTenantAdmin]

    def post(self, request):
        domain_str = request.data.get('domain', '').strip().lower()
        tenant = getattr(request, 'tenant', None)
        try:
            domain = Domain.objects.get(domain=domain_str, tenant=tenant, is_verified=False)
        except Domain.DoesNotExist:
            return Response({'success': False, 'error': {'message': 'Domain not found or already verified'}}, status=404)

        # DNS TXT record check
        import dns.resolver
        try:
            answers = dns.resolver.resolve(f'_atlascore.{domain_str}', 'TXT')
            txt_records = [str(r) for r in answers]
            expected = f'atlascore-verify={domain.verify_token}'
            if any(expected in r for r in txt_records):
                from django.utils import timezone
                domain.is_verified = True
                domain.verified_at = timezone.now()
                domain.save(update_fields=['is_verified', 'verified_at'])
                return Response({'success': True, 'message': 'Domain verified successfully'})
        except Exception:
            pass

        return Response({
            'success': False,
            'error': {'message': 'DNS TXT record not found'},
            'instructions': f'Add TXT record: _atlascore.{domain_str} → atlascore-verify={domain.verify_token}',
        }, status=400)


# ── Platform Admin Views (PLATFORM_ADMIN only) ────────────────────────────────

class PlatformTenantListView(generics.ListAPIView):
    permission_classes = [IsAuthenticated, IsPlatformAdmin]
    serializer_class   = TenantSerializer

    def get_queryset(self):
        qs = Tenant.objects.select_related('plan', 'subscription').prefetch_related('domains')
        status_filter = self.request.query_params.get('status')
        if status_filter:
            qs = qs.filter(status=status_filter)
        search = self.request.query_params.get('search')
        if search:
            qs = qs.filter(name__icontains=search)
        return qs.order_by('-created_at')

    def list(self, request, *args, **kwargs):
        return super().list(request, *args, **kwargs)


class PlatformTenantDetailView(generics.RetrieveAPIView):
    permission_classes = [IsAuthenticated, IsPlatformAdmin]
    serializer_class   = TenantSerializer
    queryset           = Tenant.objects.all()


class TenantSuspendView(APIView):
    permission_classes = [IsAuthenticated, IsPlatformAdmin]

    def post(self, request, pk):
        try:
            tenant = Tenant.objects.get(pk=pk)
        except Tenant.DoesNotExist:
            return Response({'success': False, 'error': {'message': 'Tenant not found'}}, status=404)
        reason = request.data.get('reason', '')
        tenant.status         = Tenant.Status.SUSPENDED
        tenant.suspended_at   = timezone.now()
        tenant.suspended_reason = reason
        tenant.save(update_fields=['status', 'suspended_at', 'suspended_reason'])
        return Response({'success': True, 'message': f'Tenant {tenant.name} suspended.'})


class TenantActivateView(APIView):
    permission_classes = [IsAuthenticated, IsPlatformAdmin]

    def post(self, request, pk):
        try:
            tenant = Tenant.objects.get(pk=pk)
        except Tenant.DoesNotExist:
            return Response({'success': False, 'error': {'message': 'Tenant not found'}}, status=404)
        tenant.status          = Tenant.Status.ACTIVE
        tenant.suspended_at    = None
        tenant.suspended_reason = ''
        tenant.save(update_fields=['status', 'suspended_at', 'suspended_reason'])
        return Response({'success': True, 'message': f'Tenant {tenant.name} activated.'})


class PlatformAnalyticsView(APIView):
    """
    AGGREGATE platform stats only.
    Zero tenant business data is exposed here.
    """
    permission_classes = [IsAuthenticated, IsPlatformAdmin]

    def get(self, request):
        now   = timezone.now()
        month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        last_30 = now - timedelta(days=30)

        tenants_qs = Tenant.objects.all()

        data = {
            'tenants': {
                'total':     tenants_qs.count(),
                'active':    tenants_qs.filter(status=Tenant.Status.ACTIVE).count(),
                'trial':     tenants_qs.filter(status=Tenant.Status.TRIAL).count(),
                'suspended': tenants_qs.filter(status=Tenant.Status.SUSPENDED).count(),
                'new_this_month': tenants_qs.filter(created_at__gte=month_start).count(),
                'new_last_30_days': tenants_qs.filter(created_at__gte=last_30).count(),
            },
            'subscriptions': {
                'active':   TenantSubscription.objects.filter(status=TenantSubscription.Status.ACTIVE).count(),
                'trialing': TenantSubscription.objects.filter(status=TenantSubscription.Status.TRIALING).count(),
                'past_due': TenantSubscription.objects.filter(status=TenantSubscription.Status.PAST_DUE).count(),
            },
            'by_industry': list(
                tenants_qs.values('industry').annotate(count=Count('id')).order_by('-count')
            ),
            'by_plan': list(
                tenants_qs.exclude(plan=None)
                .values('plan__name').annotate(count=Count('id')).order_by('-count')
            ),
        }
        return Response({'success': True, 'data': data})
