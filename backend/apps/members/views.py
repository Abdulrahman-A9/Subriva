"""Members views"""
from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
from django.utils import timezone
from django.db import transaction
import os
import uuid

from rest_framework.permissions import IsAuthenticated
from apps.core.permissions import IsTenantAdminOrStaff, IsSameTenant
from apps.core.cache_utils import next_sequence, tenant_cache_key, invalidate_tenant_pattern, TTL_MEMBER_CT
from .models import Member, Membership, Attendance, MemberFreeze
from .serializers import (
    MemberSerializer, MemberCreateSerializer,
    MembershipSerializer, AttendanceSerializer,
    CheckInSerializer, MemberFreezeSerializer,
)


def _generate_member_number():
    """Generate next member number: GYM-0001, GYM-0002...
    Uses Redis INCR (atomic, no race conditions) instead of COUNT(*)+1.
    """
    from django.db import connection
    prefix = getattr(connection, 'schema_name', 'GYM')[:3].upper()
    seq = next_sequence(Member)
    return f"{prefix}-{seq:04d}"


# ─── Members ──────────────────────────────────────────────────────────────────

class MemberListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsTenantAdminOrStaff]
    filterset_fields = ['status', 'gender']
    search_fields = ['first_name', 'last_name', 'email', 'phone', 'member_number']
    ordering_fields = ['created_at', 'first_name', 'last_name']

    def get_serializer_class(self):
        return MemberCreateSerializer if self.request.method == 'POST' else MemberSerializer

    def get_queryset(self):
        # Use only() to skip heavy text fields on list view — MemberSerializer handles detail on GET{pk}
        return (
            Member.objects
            .select_related('user')
            .only(
                'id', 'first_name', 'last_name', 'email', 'phone',
                'member_number', 'status', 'gender', 'photo_url', 'created_at',
                'user__id',
            )
            .order_by('-created_at')
        )

    def perform_create(self, serializer):
        member_number = _generate_member_number()
        serializer.save(
            member_number=member_number,
            status=Member.Status.INACTIVE,
        )


class MemberDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsTenantAdminOrStaff, IsSameTenant]
    serializer_class = MemberSerializer

    def get_queryset(self):
        return Member.objects.all()


class MemberPhotoUploadView(APIView):
    """POST /api/v1/members/{pk}/photo/ — Upload or replace member profile photo"""
    permission_classes = [IsTenantAdminOrStaff]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, pk):
        from django.conf import settings
        from django.shortcuts import get_object_or_404

        member = get_object_or_404(Member, pk=pk)

        photo = request.FILES.get('photo')
        if not photo:
            return Response({'detail': 'No photo file provided.'}, status=status.HTTP_400_BAD_REQUEST)

        # Validate file type
        allowed = {'image/jpeg', 'image/png', 'image/webp', 'image/gif'}
        if photo.content_type not in allowed:
            return Response({'detail': 'Unsupported file type. Use JPEG, PNG, WebP or GIF.'}, status=status.HTTP_400_BAD_REQUEST)

        # Max 5 MB
        if photo.size > 5 * 1024 * 1024:
            return Response({'detail': 'File too large. Maximum size is 5 MB.'}, status=status.HTTP_400_BAD_REQUEST)

        # Save to MEDIA_ROOT/member_photos/<member_id>/<uuid>.<ext>
        ext = os.path.splitext(photo.name)[1].lower() or '.jpg'
        filename = f"{uuid.uuid4().hex}{ext}"
        rel_path = os.path.join('member_photos', str(pk), filename)
        abs_dir = os.path.join(settings.MEDIA_ROOT, 'member_photos', str(pk))
        os.makedirs(abs_dir, exist_ok=True)
        abs_path = os.path.join(abs_dir, filename)

        with open(abs_path, 'wb') as f:
            for chunk in photo.chunks():
                f.write(chunk)

        # Build full URL
        base_url = request.build_absolute_uri('/').rstrip('/')
        photo_url = f"{base_url}{settings.MEDIA_URL}{rel_path}"

        member.photo_url = photo_url
        member.save(update_fields=['photo_url', 'updated_at'])

        return Response({'photo_url': photo_url}, status=status.HTTP_200_OK)



# ─── Memberships ──────────────────────────────────────────────────────────────

class MembershipListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsTenantAdminOrStaff]
    serializer_class = MembershipSerializer
    filterset_fields = ['status', 'member']
    ordering_fields = ['start_date', 'end_date', 'created_at']

    def get_queryset(self):
        return Membership.objects.all().select_related('member', 'plan')

    @transaction.atomic
    def perform_create(self, serializer):
        membership = serializer.save(
            created_by=self.request.user,
        )
        # Activate the member when they get an active membership
        if membership.status == Membership.Status.ACTIVE:
            Member.objects.filter(id=membership.member_id).update(status=Member.Status.ACTIVE)


class MembershipDetailView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsTenantAdminOrStaff, IsSameTenant]
    serializer_class = MembershipSerializer

    def get_queryset(self):
        return Membership.objects.all()


# ─── Attendance ───────────────────────────────────────────────────────────────

class CheckInView(APIView):
    """POST /api/v1/members/check-in/ — Record a gym check-in"""
    permission_classes = [IsTenantAdminOrStaff]

    def post(self, request):
        serializer = CheckInSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        try:
            member = Member.objects.get(id=data['member_id'])
        except Member.DoesNotExist:
            return Response({'error': {'message': 'Member not found.'}}, status=404)

        if member.status != Member.Status.ACTIVE:
            return Response({
                'error': {'message': f"Member status is {member.status}. Cannot check in."}
            }, status=400)

        # Check if already checked in (no checkout yet)
        open_attendance = Attendance.objects.filter(
            member=member, check_out_at__isnull=True
        ).first()
        if open_attendance:
            return Response({
                'error': {'message': 'Member is already checked in. Check out first.'}
            }, status=400)

        attendance = Attendance.objects.create(
            member=member,
            branch_id=data.get('branch_id'),
            method=data.get('method', 'MANUAL'),
            notes=data.get('notes', ''),
            recorded_by=request.user,
        )

        return Response(AttendanceSerializer(attendance).data, status=201)


class CheckOutView(APIView):
    """POST /api/v1/members/check-out/ — Record gym check-out"""
    permission_classes = [IsTenantAdminOrStaff]

    def post(self, request):
        member_id = request.data.get('member_id')
        try:
            member = Member.objects.get(id=member_id)
        except Member.DoesNotExist:
            return Response({'error': {'message': 'Member not found.'}}, status=404)

        attendance = Attendance.objects.filter(
            member=member, check_out_at__isnull=True
        ).first()
        if not attendance:
            return Response({'error': {'message': 'No open check-in found for this member.'}}, status=400)

        attendance.check_out_at = timezone.now()
        attendance.save(update_fields=['check_out_at'])
        return Response(AttendanceSerializer(attendance).data)


class AttendanceListView(generics.ListAPIView):
    permission_classes = [IsTenantAdminOrStaff]
    serializer_class = AttendanceSerializer
    filterset_fields = ['member', 'branch', 'method']
    ordering_fields = ['check_in_at']

    def get_queryset(self):
        qs = Attendance.objects.all().select_related('member', 'branch').order_by('-check_in_at')
        date_str = self.request.query_params.get('date')
        if date_str:
            qs = qs.filter(check_in_at__date=date_str)
        return qs


class MemberSelfView(APIView):
    """
    GET /api/v1/members/me/
    Member portal — returns the logged-in user's member profile
    along with stats, active membership, recent attendance, and invoices.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        from datetime import timedelta

        member = (
            Member.objects
            .filter(user=request.user)
            .select_related('user')
            .first()
        )
        if not member:
            return Response(
                {'success': False, 'error': {'message': 'No member profile found for this user.'}},
                status=status.HTTP_404_NOT_FOUND,
            )

        now = timezone.now()
        month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)

        # Attendance stats
        all_att = Attendance.objects.filter(member=member).order_by('-check_in_at')
        visits_this_month = all_att.filter(check_in_at__gte=month_start).count()
        total_visits = all_att.count()

        # Active streak (consecutive calendar days)
        active_streak = 0
        today = now.date()
        for i in range(365):
            if all_att.filter(check_in_at__date=today - timedelta(days=i)).exists():
                active_streak += 1
            else:
                break

        # Active membership
        active_membership = (
            Membership.objects
            .filter(member=member, status=Membership.Status.ACTIVE)
            .select_related('plan')
            .first()
        )

        # Recent attendance (latest 20)
        recent_attendance = all_att[:20]

        # Invoices
        from apps.billing.models import Invoice
        from apps.billing.serializers import InvoiceSerializer
        invoices = Invoice.objects.filter(member=member).order_by('-created_at')[:20]

        return Response({
            'success': True,
            'member': MemberSerializer(member).data,
            'stats': {
                'visits_this_month': visits_this_month,
                'total_visits': total_visits,
                'active_streak': active_streak,
                'member_since': member.created_at.isoformat(),
            },
            'active_membership': MembershipSerializer(active_membership).data if active_membership else None,
            'recent_attendance': AttendanceSerializer(recent_attendance, many=True).data,
            'invoices': InvoiceSerializer(invoices, many=True).data,
        })


# ─── Freeze ───────────────────────────────────────────────────────────────────

class MemberFreezeView(APIView):
    """POST /api/v1/members/<id>/freeze/ — Freeze a member's membership"""
    permission_classes = [IsTenantAdminOrStaff]

    @transaction.atomic
    def post(self, request, pk):
        try:
            member = Member.objects.get(id=pk)
        except Member.DoesNotExist:
            return Response({'error': {'message': 'Member not found.'}}, status=404)

        membership = member.active_membership
        if not membership:
            return Response({'error': {'message': 'No active membership to freeze.'}}, status=400)

        serializer = MemberFreezeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        freeze_days = (serializer.validated_data['end_date'] - serializer.validated_data['start_date']).days
        allowed = membership.plan.freeze_allowed_days - membership.total_freeze_days_used

        if freeze_days > allowed:
            return Response({
                'error': {'message': f"Only {allowed} freeze days remaining for this membership."}
            }, status=400)

        freeze = serializer.save(
            membership=membership,
            approved_by=request.user,
        )

        # Update membership status and extend end date
        from dateutil.relativedelta import relativedelta
        from datetime import timedelta
        membership.status = Membership.Status.FROZEN
        membership.total_freeze_days_used += freeze_days
        membership.end_date = membership.end_date + timedelta(days=freeze_days)
        membership.save(update_fields=['status', 'total_freeze_days_used', 'end_date'])

        member.status = Member.Status.FROZEN
        member.save(update_fields=['status'])

        return Response(MemberFreezeSerializer(freeze).data, status=201)
