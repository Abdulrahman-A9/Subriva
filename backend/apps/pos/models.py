"""
AtlasCore — POS App Models
ProductCategory, Product, Sale, SaleItem
"""
import uuid
from django.db import models
from django.utils.translation import gettext_lazy as _
from django.core.validators import MinValueValidator


class ProductCategory(models.Model):
    id    = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name  = models.CharField(max_length=100)
    icon  = models.CharField(max_length=50, blank=True, help_text="Lucide icon name")
    order = models.PositiveIntegerField(default=0)

    class Meta:
        app_label = 'pos'
        db_table  = 'pos_product_categories'
        ordering  = ['order', 'name']

    def __str__(self):
        return self.name


class Product(models.Model):
    id          = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    category    = models.ForeignKey(ProductCategory, on_delete=models.SET_NULL,
                                    null=True, blank=True, related_name='products')
    name        = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    sku         = models.CharField(max_length=100, blank=True, db_index=True)
    price       = models.DecimalField(max_digits=10, decimal_places=2,
                                      validators=[MinValueValidator(0)])
    cost_price  = models.DecimalField(max_digits=10, decimal_places=2, default=0,
                                      validators=[MinValueValidator(0)])
    stock       = models.IntegerField(default=0, help_text="Current stock quantity")
    track_stock = models.BooleanField(default=True)
    is_active   = models.BooleanField(default=True, db_index=True)
    image_url   = models.URLField(blank=True, null=True)
    created_at  = models.DateTimeField(auto_now_add=True)
    updated_at  = models.DateTimeField(auto_now=True)

    class Meta:
        app_label = 'pos'
        db_table  = 'pos_products'
        ordering  = ['category__order', 'name']
        indexes   = [
            models.Index(fields=['is_active', 'category']),
        ]

    def __str__(self):
        return self.name


class Sale(models.Model):
    class PaymentMethod(models.TextChoices):
        CASH    = 'CASH',   _('Cash')
        CARD    = 'CARD',   _('Card')
        WALLET  = 'WALLET', _('Wallet')
        ONLINE  = 'ONLINE', _('Online')

    id         = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    sale_number = models.CharField(max_length=50, unique=True, db_index=True)
    member     = models.ForeignKey('members.Member', on_delete=models.SET_NULL,
                                   null=True, blank=True, related_name='pos_sales')
    cashier    = models.ForeignKey('core.User', on_delete=models.SET_NULL,
                                   null=True, blank=True, related_name='pos_sales')
    subtotal   = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    discount   = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    tax        = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total      = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    payment_method = models.CharField(max_length=20, choices=PaymentMethod.choices,
                                      default=PaymentMethod.CASH)
    notes      = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        app_label = 'pos'
        db_table  = 'pos_sales'
        ordering  = ['-created_at']
        indexes   = [
            models.Index(fields=['member', 'created_at']),
            models.Index(fields=['cashier', 'created_at']),
        ]

    def __str__(self):
        return f"Sale #{self.sale_number}"

    def save(self, *args, **kwargs):
        if not self.sale_number:
            import datetime
            today = datetime.date.today().strftime('%Y%m%d')
            count = Sale.objects.filter(created_at__date=datetime.date.today()).count() + 1
            self.sale_number = f"POS-{today}-{count:04d}"
        super().save(*args, **kwargs)


class SaleItem(models.Model):
    id       = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    sale     = models.ForeignKey(Sale, on_delete=models.CASCADE, related_name='items')
    product  = models.ForeignKey(Product, on_delete=models.PROTECT, related_name='sale_items')
    quantity = models.PositiveIntegerField(default=1)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    line_total = models.DecimalField(max_digits=10, decimal_places=2)

    class Meta:
        app_label = 'pos'
        db_table  = 'pos_sale_items'

    def save(self, *args, **kwargs):
        self.line_total = self.unit_price * self.quantity
        super().save(*args, **kwargs)
