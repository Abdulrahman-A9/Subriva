from rest_framework import serializers
from django.db import transaction
from .models import ProductCategory, Product, Sale, SaleItem


class ProductCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model  = ProductCategory
        fields = ['id', 'name', 'icon', 'order']
        read_only_fields = ['id']


class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True, allow_null=True)

    class Meta:
        model  = Product
        fields = ['id', 'category', 'category_name', 'name', 'description',
                  'sku', 'price', 'cost_price', 'stock', 'track_stock',
                  'is_active', 'image_url', 'created_at']
        read_only_fields = ['id', 'created_at']


class SaleItemInputSerializer(serializers.Serializer):
    product  = serializers.UUIDField()
    quantity = serializers.IntegerField(min_value=1)


class SaleItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)

    class Meta:
        model  = SaleItem
        fields = ['id', 'product', 'product_name', 'quantity', 'unit_price', 'line_total']
        read_only_fields = ['id', 'line_total', 'product_name']


class SaleSerializer(serializers.ModelSerializer):
    items        = SaleItemSerializer(many=True, read_only=True)
    member_name  = serializers.CharField(source='member.full_name', read_only=True, allow_null=True)
    cashier_name = serializers.CharField(source='cashier.full_name', read_only=True, allow_null=True)

    class Meta:
        model  = Sale
        fields = ['id', 'sale_number', 'member', 'member_name',
                  'cashier', 'cashier_name', 'items',
                  'subtotal', 'discount', 'tax', 'total',
                  'payment_method', 'notes', 'created_at']
        read_only_fields = ['id', 'sale_number', 'subtotal', 'tax', 'total',
                            'created_at', 'member_name', 'cashier_name']


class SaleCreateSerializer(serializers.Serializer):
    """Create a new POS sale atomically."""
    member         = serializers.UUIDField(required=False, allow_null=True)
    items          = SaleItemInputSerializer(many=True)
    discount       = serializers.DecimalField(max_digits=10, decimal_places=2, default=0, min_value=0)
    payment_method = serializers.ChoiceField(choices=Sale.PaymentMethod.choices, default='CASH')
    notes          = serializers.CharField(required=False, allow_blank=True, default='')

    @transaction.atomic
    def create(self, validated_data):
        items_data  = validated_data['items']
        discount    = validated_data.get('discount', 0)
        member_id   = validated_data.get('member')
        cashier     = self.context['request'].user

        # Resolve products
        product_ids = [i['product'] for i in items_data]
        products    = {str(p.id): p for p in Product.objects.filter(id__in=product_ids)}

        subtotal = 0
        for item_data in items_data:
            product = products.get(str(item_data['product']))
            if not product:
                raise serializers.ValidationError(f"Product {item_data['product']} not found")
            subtotal += product.price * item_data['quantity']

        TAX_RATE = 15  # 15% VAT Saudi Arabia
        tax   = round(subtotal * TAX_RATE / 100, 2)
        total = subtotal + tax - discount

        # Create sale
        member = None
        if member_id:
            from apps.members.models import Member
            member = Member.objects.filter(id=member_id).first()

        sale = Sale.objects.create(
            member=member,
            cashier=cashier,
            subtotal=subtotal,
            discount=discount,
            tax=tax,
            total=total,
            payment_method=validated_data['payment_method'],
            notes=validated_data.get('notes', ''),
        )

        # Create items & update stock
        for item_data in items_data:
            product = products[str(item_data['product'])]
            qty     = item_data['quantity']
            SaleItem.objects.create(
                sale=sale,
                product=product,
                quantity=qty,
                unit_price=product.price,
            )
            if product.track_stock:
                product.stock = max(0, product.stock - qty)
                product.save(update_fields=['stock'])

        return sale
