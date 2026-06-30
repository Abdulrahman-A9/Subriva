"""
AtlasCore — Billing App Models
Invoice, Payment, PaymentGateway
"""
import uuid
from django.db import models
from django.utils.translation import gettext_lazy as _
from django.utils import timezone
from django.core.validators import MinValueValidator


class Invoice(models.Model):
    """
    Invoice for a member's membership purchase.
    """

    class Status(models.TextChoices):
        DRAFT    = 'DRAFT',    _('Draft')
        PENDING  = 'PENDING',  _('Pending Payment')
        PAID     = 'PAID',     _('Paid')
        PARTIAL  = 'PARTIAL',  _('Partially Paid')
        OVERDUE  = 'OVERDUE',  _('Overdue')
        REFUNDED = 'REFUNDED', _('Refunded')
        VOID     = 'VOID',     _('Voided')

    id             = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    member         = models.ForeignKey('members.Member', on_delete=models.CASCADE, related_name='invoices')
    membership     = models.ForeignKey('members.Membership', on_delete=models.SET_NULL, null=True, blank=True,
                                        related_name='invoices')

    # Invoice Number (human-readable)
    invoice_number = models.CharField(max_length=50, unique=True, db_index=True)

    # Amounts
    subtotal       = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)])
    discount       = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    tax_rate       = models.DecimalField(max_digits=5, decimal_places=2, default=15,
                                          help_text="VAT % (default 15% Saudi Arabia)")
    tax_amount     = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total          = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)])
    amount_paid    = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    currency       = models.CharField(max_length=3, default='SAR')

    # Status & Dates
    status         = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING, db_index=True)
    due_date       = models.DateField(null=True, blank=True)
    paid_at        = models.DateTimeField(null=True, blank=True)

    # Notes
    notes          = models.TextField(blank=True)
    created_by     = models.ForeignKey('core.User', on_delete=models.SET_NULL, null=True, related_name='created_invoices')
    created_at     = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at     = models.DateTimeField(auto_now=True)

    class Meta:
        app_label    = 'billing'
        db_table     = 'invoices'
        ordering     = ['-created_at']
        verbose_name = _('Invoice')
        indexes = [
            models.Index(fields=['status']),
            models.Index(fields=['created_at']),
            models.Index(fields=['member', 'status']),
        ]

    def __str__(self):
        return f"Invoice {self.invoice_number} — {self.member.full_name} — SAR {self.total}"

    def calculate_totals(self):
        """Recalculate tax and total from subtotal + discount"""
        net = self.subtotal - self.discount
        self.tax_amount = (net * self.tax_rate) / 100
        self.total = net + self.tax_amount
        return self

    @property
    def balance_due(self):
        return self.total - self.amount_paid

    def mark_paid(self):
        self.status = self.Status.PAID
        self.amount_paid = self.total
        self.paid_at = timezone.now()
        self.save(update_fields=['status', 'amount_paid', 'paid_at'])


class Coupon(models.Model):
    """
    Discount coupon for POS sales and memberships.
    Supports fixed-amount or percentage discounts with usage limits.
    """

    class DiscountType(models.TextChoices):
        PERCENTAGE = 'PERCENTAGE', _('Percentage')
        FIXED      = 'FIXED',      _('Fixed Amount')

    class Status(models.TextChoices):
        ACTIVE   = 'ACTIVE',   _('Active')
        INACTIVE = 'INACTIVE', _('Inactive')
        EXPIRED  = 'EXPIRED',  _('Expired')

    id              = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    code            = models.CharField(max_length=50, unique=True, db_index=True)
    name            = models.CharField(max_length=150)
    description     = models.TextField(blank=True)
    discount_type   = models.CharField(max_length=15, choices=DiscountType.choices, default=DiscountType.PERCENTAGE)
    discount_value  = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)])
    max_discount    = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True,
                                          help_text='Cap for percentage discounts')
    min_order_value = models.DecimalField(max_digits=10, decimal_places=2, default=0,
                                          help_text='Minimum cart total to apply coupon')
    usage_limit     = models.PositiveIntegerField(null=True, blank=True,
                                                   help_text='Total uses allowed. Null = unlimited')
    usage_count     = models.PositiveIntegerField(default=0)
    applies_to      = models.CharField(max_length=20, default='ALL',
                                       choices=[('ALL', 'All'), ('POS', 'POS Sales'), ('MEMBERSHIP', 'Memberships')])
    is_active       = models.BooleanField(default=True)
    valid_from      = models.DateTimeField(default=timezone.now)
    valid_until     = models.DateTimeField(null=True, blank=True)
    created_by      = models.ForeignKey('core.User', on_delete=models.SET_NULL, null=True, related_name='created_coupons')
    created_at      = models.DateTimeField(auto_now_add=True)
    updated_at      = models.DateTimeField(auto_now=True)

    class Meta:
        app_label    = 'billing'
        db_table     = 'coupons'
        ordering     = ['-created_at']
        verbose_name = _('Coupon')

    def __str__(self):
        return f"{self.code} — {self.name}"

    @property
    def status(self):
        now = timezone.now()
        if not self.is_active:
            return self.Status.INACTIVE
        if self.valid_until and now > self.valid_until:
            return self.Status.EXPIRED
        if self.usage_limit and self.usage_count >= self.usage_limit:
            return self.Status.EXPIRED
        return self.Status.ACTIVE

    def compute_discount(self, order_total: float) -> float:
        """Return the discount amount for a given order total."""
        if float(order_total) < float(self.min_order_value):
            return 0.0
        if self.discount_type == self.DiscountType.PERCENTAGE:
            disc = float(order_total) * float(self.discount_value) / 100
            if self.max_discount:
                disc = min(disc, float(self.max_discount))
            return round(disc, 2)
        return min(float(self.discount_value), float(order_total))


class Payment(models.Model):
    """
    A payment transaction against an invoice.
    One invoice can have multiple partial payments.
    """

    class Method(models.TextChoices):
        CASH         = 'CASH',         _('Cash')
        CREDIT_CARD  = 'CREDIT_CARD',  _('Credit Card')
        MADA         = 'MADA',         _('Mada')
        APPLE_PAY    = 'APPLE_PAY',    _('Apple Pay')
        BANK_TRANSFER = 'BANK_TRANSFER', _('Bank Transfer')
        STRIPE       = 'STRIPE',       _('Stripe')
        MOYASAR      = 'MOYASAR',      _('Moyasar')

    class Status(models.TextChoices):
        PENDING   = 'PENDING',   _('Pending')
        SUCCEEDED = 'SUCCEEDED', _('Succeeded')
        FAILED    = 'FAILED',    _('Failed')
        REFUNDED  = 'REFUNDED',  _('Refunded')

    id             = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    invoice        = models.ForeignKey(Invoice, on_delete=models.CASCADE, related_name='payments')

    amount         = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)])
    currency       = models.CharField(max_length=3, default='SAR')
    method         = models.CharField(max_length=20, choices=Method.choices)
    status         = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING, db_index=True)

    # Gateway reference
    gateway_transaction_id = models.CharField(max_length=255, blank=True, null=True)
    gateway_response       = models.JSONField(default=dict, help_text="Raw response from payment gateway")

    notes          = models.TextField(blank=True)
    collected_by   = models.ForeignKey('core.User', on_delete=models.SET_NULL, null=True, related_name='collected_payments')
    created_at     = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        app_label    = 'billing'
        db_table     = 'payments'
        ordering     = ['-created_at']
        verbose_name = _('Payment')
        indexes = [
            models.Index(fields=['created_at']),
            models.Index(fields=['invoice', 'status']),
        ]

    def __str__(self):
        return f"Payment SAR {self.amount} [{self.status}] → {self.invoice.invoice_number}"
