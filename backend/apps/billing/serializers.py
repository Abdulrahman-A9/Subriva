"""Billing serializers"""
from rest_framework import serializers
from .models import Invoice, Payment


class PaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        exclude = ['tenant']
        read_only_fields = ['id', 'created_at', 'gateway_response']


class InvoiceSerializer(serializers.ModelSerializer):
    payments     = PaymentSerializer(many=True, read_only=True)
    member_name  = serializers.CharField(source='member.full_name', read_only=True)
    balance_due  = serializers.ReadOnlyField()

    class Meta:
        model = Invoice
        exclude = ['tenant']
        read_only_fields = ['id', 'invoice_number', 'created_at', 'updated_at', 'paid_at',
                            'amount_paid', 'tax_amount', 'total']


class InvoiceCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Invoice
        fields = ['member', 'membership', 'subtotal', 'discount', 'tax_rate', 'due_date', 'notes']

    def create(self, validated_data):
        validated_data['calculate_totals'] = True
        return super().create(validated_data)


class RecordPaymentSerializer(serializers.Serializer):
    amount   = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=0)
    method   = serializers.ChoiceField(choices=Payment.Method.choices)
    notes    = serializers.CharField(required=False, allow_blank=True)


from .models import Coupon  # noqa: E402


class CouponSerializer(serializers.ModelSerializer):
    status         = serializers.ReadOnlyField()
    created_by_name = serializers.CharField(source='created_by.full_name', read_only=True, default='')

    class Meta:
        model  = Coupon
        fields = [
            'id', 'code', 'name', 'description', 'discount_type', 'discount_value',
            'max_discount', 'min_order_value', 'usage_limit', 'usage_count',
            'applies_to', 'is_active', 'valid_from', 'valid_until',
            'status', 'created_by_name', 'created_at',
        ]
        read_only_fields = ['id', 'usage_count', 'created_at', 'status', 'created_by_name']


class CouponValidateSerializer(serializers.Serializer):
    code        = serializers.CharField(max_length=50)
    order_total = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=0)
