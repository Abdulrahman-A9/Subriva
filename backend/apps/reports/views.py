"""
apps/reports/views.py

Tenant-scoped analytics and reports.
All queries run against the CURRENT tenant's schema automatically
because django-tenants changes the search_path to tenant schema.

Platform owner CANNOT call these endpoints from public schema.
"""

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.utils import timezone
from django.db.models import Count, Sum, Avg, F, Q
from datetime import timedelta

from apps.core.permissions import IsTenantAdminOrStaff


class DashboardSummaryView(APIView):
    """Tenant dashboard — aggregate stats, NO sensitive personal data."""
    permission_classes = [IsAuthenticated, IsTenantAdminOrStaff]

    def get(self, request):
        from apps.members.models import Member, Membership, Attendance
        from apps.billing.models import Invoice

        now         = timezone.now()
        today       = now.date()
        month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)

        # Members
        total_members  = Member.objects.count()
        active_members = Member.objects.filter(status='ACTIVE').count()
        new_this_month = Member.objects.filter(created_at__gte=month_start).count()
        expiring_7days = Membership.objects.filter(
            status='ACTIVE',
            end_date__range=(today, today + timedelta(days=7))
        ).count()

        # Attendance today
        attendance_today = Attendance.objects.filter(
            check_in_at__date=today
        ).count()

        # Billing
        revenue_this_month = Invoice.objects.filter(
            status='PAID', paid_at__gte=month_start
        ).aggregate(total=Sum('total'))['total'] or 0

        pending_invoices = Invoice.objects.filter(
            status__in=['PENDING', 'PARTIAL']
        ).count()

        overdue_invoices = Invoice.objects.filter(
            status='OVERDUE'
        ).count()

        # Weekly attendance chart (last 7 days)
        from django.db.models.functions import TruncDate
        attendance_7 = (
            Attendance.objects
            .filter(check_in_at__date__gte=today - timedelta(days=6))
            .annotate(date=TruncDate('check_in_at'))
            .values('date')
            .annotate(count=Count('id'))
            .order_by('date')
        )
        att_map = {str(r['date']): r['count'] for r in attendance_7}
        DAYS_AR = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت']
        attendance_week = []
        for i in range(6, -1, -1):
            d = today - timedelta(days=i)
            attendance_week.append({
                'date':  d.isoformat(),
                'day':   DAYS_AR[d.weekday()],
                'count': att_map.get(str(d), 0),
            })

        # Expiring memberships next 14 days (with member name)
        expiring_list = (
            Membership.objects
            .filter(status='ACTIVE', end_date__range=(today, today + timedelta(days=14)))
            .select_related('member', 'plan')
            .order_by('end_date')[:20]
        )
        expiring_memberships = [
            {
                'id':             str(ms.id),
                'member_id':      str(ms.member_id),
                'member_name':    ms.member.full_name,
                'plan_name':      ms.plan.name,
                'end_date':       ms.end_date.isoformat(),
                'days_remaining': (ms.end_date - today).days,
                'status':         ms.status,
            }
            for ms in expiring_list
        ]

        return Response({
            'success': True,
            'data': {
                'members': {
                    'total':            total_members,
                    'active':           active_members,
                    'new_this_month':   new_this_month,
                    'expiring_7_days':  expiring_7days,
                },
                'attendance': {
                    'today': attendance_today,
                    'week':  attendance_week,
                },
                'billing': {
                    'revenue_this_month':      float(revenue_this_month),
                    'pending_invoices_count':  pending_invoices,
                    'overdue_invoices_count':  overdue_invoices,
                },
                'expiring_memberships': expiring_memberships,
            }
        })


class RevenueReportView(APIView):
    """Monthly revenue breakdown for the last 12 months."""
    permission_classes = [IsAuthenticated, IsTenantAdminOrStaff]

    def get(self, request):
        from apps.billing.models import Invoice
        from django.db.models.functions import TruncMonth

        months = 12
        since  = timezone.now() - timedelta(days=365)

        data = (
            Invoice.objects.filter(status='PAID', paid_at__gte=since)
            .annotate(month=TruncMonth('paid_at'))
            .values('month')
            .annotate(revenue=Sum('total'), count=Count('id'))
            .order_by('month')
        )

        return Response({
            'success': True,
            'data': [
                {
                    'month':   row['month'].strftime('%Y-%m'),
                    'revenue': float(row['revenue']),
                    'count':   row['count'],
                }
                for row in data
            ]
        })


class AttendanceReportView(APIView):
    """Daily attendance for last 30 days."""
    permission_classes = [IsAuthenticated, IsTenantAdminOrStaff]

    def get(self, request):
        from apps.members.models import Attendance
        from django.db.models.functions import TruncDate

        since = timezone.now() - timedelta(days=30)
        data  = (
            Attendance.objects.filter(check_in_at__gte=since)
            .annotate(date=TruncDate('check_in_at'))
            .values('date')
            .annotate(count=Count('id'))
            .order_by('date')
        )
        return Response({
            'success': True,
            'data': [{'date': row['date'].isoformat(), 'count': row['count']} for row in data]
        })


class MemberRetentionView(APIView):
    """Member status breakdown."""
    permission_classes = [IsAuthenticated, IsTenantAdminOrStaff]

    def get(self, request):
        from apps.members.models import Member
        breakdown = Member.objects.values('status').annotate(count=Count('id'))
        return Response({
            'success': True,
            'data': list(breakdown)
        })
