"""Billing views"""
from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from django.db import transaction
from django.db.models import Sum, Count, Q
from django.utils import timezone

from apps.core.permissions import IsTenantAdminOrStaff, IsSameTenant
from apps.core.cache_utils import next_sequence, tenant_cache_key, invalidate_tenant_pattern, TTL_SUMMARY
from django.core.cache import cache
from .models import Invoice, Payment, Coupon
from .serializers import (
    InvoiceSerializer, InvoiceCreateSerializer, PaymentSerializer,
    RecordPaymentSerializer, CouponSerializer, CouponValidateSerializer,
)


def _generate_invoice_number():
    """INV-2026-0001 — atomic Redis INCR, no COUNT(*) race condition"""
    year = timezone.now().year
    seq  = next_sequence(Invoice, extra_filter={'created_at__year': year})
    return f"INV-{year}-{seq:04d}"


class InvoiceListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsTenantAdminOrStaff]
    filterset_fields = ['status', 'member']
    ordering_fields = ['created_at', 'due_date', 'total']

    def get_serializer_class(self):
        return InvoiceCreateSerializer if self.request.method == 'POST' else InvoiceSerializer

    def get_queryset(self):
        return (
            Invoice.objects
            .select_related('member')
            .only(
                'id', 'invoice_number', 'status', 'total', 'amount_paid',
                'due_date', 'created_at', 'paid_at',
                'member__id', 'member__first_name', 'member__last_name',
            )
            .prefetch_related('payments')
            .order_by('-created_at')
        )

    @transaction.atomic
    def perform_create(self, serializer):
        invoice = serializer.save(
            invoice_number=_generate_invoice_number(),
            created_by=self.request.user,
        )
        invoice.calculate_totals()
        invoice.save()
        # Invalidate billing summary cache on new invoice
        invalidate_tenant_pattern('billing_summary')


class InvoiceDetailView(generics.RetrieveAPIView):
    permission_classes = [IsTenantAdminOrStaff, IsSameTenant]
    serializer_class = InvoiceSerializer

    def get_queryset(self):
        return Invoice.objects.all().prefetch_related('payments')


class RecordPaymentView(APIView):
    """POST /api/v1/billing/invoices/<id>/pay/ — Record a payment"""
    permission_classes = [IsTenantAdminOrStaff]

    @transaction.atomic
    def post(self, request, pk):
        try:
            invoice = Invoice.objects.get(id=pk)
        except Invoice.DoesNotExist:
            return Response({'error': {'message': 'Invoice not found.'}}, status=404)

        if invoice.status == Invoice.Status.PAID:
            return Response({'error': {'message': 'Invoice is already fully paid.'}}, status=400)

        serializer = RecordPaymentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        # Validate amount does not exceed balance due
        if data['amount'] > invoice.balance_due:
            return Response({
                'error': {'message': f"Amount exceeds balance due (SAR {invoice.balance_due})."}
            }, status=400)

        payment = Payment.objects.create(
            invoice=invoice,
            amount=data['amount'],
            method=data['method'],
            notes=data.get('notes', ''),
            status=Payment.Status.SUCCEEDED,
            collected_by=request.user,
        )

        # Update invoice amount paid and status
        invoice.amount_paid += data['amount']
        if invoice.amount_paid >= invoice.total:
            invoice.status = Invoice.Status.PAID
            invoice.paid_at = timezone.now()
        elif invoice.amount_paid > 0:
            invoice.status = Invoice.Status.PARTIAL
        invoice.save(update_fields=['amount_paid', 'status', 'paid_at'])
        # Invalidate billing summary cache
        invalidate_tenant_pattern('billing_summary')

        return Response(PaymentSerializer(payment).data, status=201)


class BillingSummaryView(APIView):
    """GET /api/v1/billing/summary/ — Revenue summary for dashboard (cached 5 min)"""
    permission_classes = [IsTenantAdminOrStaff]

    def get(self, request):
        from datetime import date

        cache_key = tenant_cache_key('billing_summary')
        cached = cache.get(cache_key)
        if cached:
            return Response(cached)

        today      = date.today()
        month_start = today.replace(day=1)

        # Single DB round-trip using conditional aggregation (vs 5 separate queries)
        from django.db.models import Case, When, DecimalField, IntegerField
        agg = Invoice.objects.aggregate(
            total_revenue_this_month=Sum(
                Case(When(status=Invoice.Status.PAID, paid_at__date__gte=month_start, then='total'),
                     default=0, output_field=DecimalField())
            ),
            pending_invoices_count=Count(
                Case(When(status__in=[Invoice.Status.PENDING, Invoice.Status.PARTIAL], then=1),
                     output_field=IntegerField())
            ),
            pending_invoices_amount=Sum(
                Case(When(status__in=[Invoice.Status.PENDING, Invoice.Status.PARTIAL], then='total'),
                     default=0, output_field=DecimalField())
            ),
            overdue_count=Count(
                Case(When(status=Invoice.Status.OVERDUE, then=1),
                     output_field=IntegerField())
            ),
            total_paid_all_time=Sum(
                Case(When(status=Invoice.Status.PAID, then='total'),
                     default=0, output_field=DecimalField())
            ),
        )

        summary = {
            'total_revenue_this_month': float(agg['total_revenue_this_month'] or 0),
            'pending_invoices_count':   agg['pending_invoices_count'] or 0,
            'pending_invoices_amount':  float(agg['pending_invoices_amount'] or 0),
            'overdue_count':            agg['overdue_count'] or 0,
            'total_paid_all_time':      float(agg['total_paid_all_time'] or 0),
        }

        cache.set(cache_key, summary, TTL_SUMMARY)
        return Response(summary)


# ─── Coupons ──────────────────────────────────────────────────────────────────

class CouponListCreateView(generics.ListCreateAPIView):
    """GET/POST /api/v1/billing/coupons/ — List & create coupons"""
    permission_classes = [IsTenantAdminOrStaff]
    serializer_class = CouponSerializer

    def get_queryset(self):
        qs = Coupon.objects.all()
        search = self.request.query_params.get('search', '').strip()
        if search:
            qs = qs.filter(Q(code__icontains=search) | Q(name__icontains=search))
        status_filter = self.request.query_params.get('status')
        if status_filter == 'ACTIVE':
            qs = qs.filter(is_active=True)
        elif status_filter == 'INACTIVE':
            qs = qs.filter(is_active=False)
        return qs

    def perform_create(self, serializer):
        code = serializer.validated_data.get('code', '').upper().strip()
        serializer.save(
            code=code or self._generate_code(),
            created_by=self.request.user,
        )

    @staticmethod
    def _generate_code():
        import random, string
        return 'SUBRIVE-' + ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))


class CouponDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET/PATCH/DELETE /api/v1/billing/coupons/<id>/"""
    permission_classes = [IsTenantAdminOrStaff]
    serializer_class = CouponSerializer
    queryset = Coupon.objects.all()


class CouponValidateView(APIView):
    """
    POST /api/v1/billing/coupons/validate/
    Validate a coupon code against an order total and return discount amount.
    """
    permission_classes = [IsTenantAdminOrStaff]

    def post(self, request):
        serializer = CouponValidateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        try:
            coupon = Coupon.objects.get(code=data['code'].upper().strip())
        except Coupon.DoesNotExist:
            return Response(
                {'valid': False, 'error': 'كود الخصم غير صحيح أو منتهي الصلاحية'},
                status=400,
            )

        if coupon.status != 'ACTIVE':
            return Response(
                {'valid': False, 'error': 'كود الخصم غير نشط أو انتهت صلاحيته'},
                status=400,
            )

        discount_amount = coupon.compute_discount(data['order_total'])
        return Response({
            'valid': True,
            'coupon_id': str(coupon.id),
            'code': coupon.code,
            'name': coupon.name,
            'discount_type': coupon.discount_type,
            'discount_value': float(coupon.discount_value),
            'discount_amount': discount_amount,
            'final_total': float(data['order_total']) - discount_amount,
        })


