"""
AtlasCore — Contracts App Models
ContractTemplate, MemberContract
"""
import uuid
from django.db import models
from django.utils.translation import gettext_lazy as _


class ContractTemplate(models.Model):
    """
    A reusable contract template created by the gym owner.
    Supports variable substitution: {{member_name}}, {{plan_name}}, {{start_date}}, etc.
    """
    id          = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name        = models.CharField(max_length=255, help_text="اسم القالب (للداخل فقط)")
    title       = models.CharField(max_length=255, help_text="عنوان العقد (يظهر للعضو)")
    body        = models.TextField(help_text="نص العقد. استخدم {{member_name}}, {{plan_name}}, {{start_date}}, {{end_date}}, {{price}}")
    is_default  = models.BooleanField(default=False, help_text="قالب افتراضي يُستخدم عند إنشاء عضوية جديدة")
    is_active   = models.BooleanField(default=True)
    created_by  = models.ForeignKey('core.User', on_delete=models.SET_NULL, null=True, blank=True)
    created_at  = models.DateTimeField(auto_now_add=True)
    updated_at  = models.DateTimeField(auto_now=True)

    class Meta:
        app_label = 'contracts'
        db_table  = 'contract_templates'
        ordering  = ['-is_default', 'name']

    def __str__(self):
        return self.name


class MemberContract(models.Model):
    """
    A contract issued to a specific member, optionally signed.
    """
    class Status(models.TextChoices):
        PENDING  = 'PENDING',  _('Pending Signature')
        SIGNED   = 'SIGNED',   _('Signed')
        EXPIRED  = 'EXPIRED',  _('Expired')
        REVOKED  = 'REVOKED',  _('Revoked')

    id          = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    template    = models.ForeignKey(ContractTemplate, on_delete=models.PROTECT, related_name='member_contracts')
    member      = models.ForeignKey('members.Member', on_delete=models.CASCADE, related_name='contracts')
    membership  = models.ForeignKey('members.Membership', on_delete=models.SET_NULL, null=True, blank=True,
                                    related_name='contracts')

    # The rendered contract body (with vars substituted)
    rendered_body = models.TextField(help_text="النص النهائي بعد استبدال المتغيرات")

    # Signature
    status      = models.CharField(max_length=20, choices=Status.choices,
                                   default=Status.PENDING, db_index=True)
    signed_at   = models.DateTimeField(null=True, blank=True)
    # Signature image stored as base64 data-url or file path
    signature   = models.TextField(blank=True, help_text="بيانات التوقيع (base64 PNG)")
    signature_ip = models.GenericIPAddressField(null=True, blank=True)

    # Created by staff
    created_by  = models.ForeignKey('core.User', on_delete=models.SET_NULL, null=True, blank=True,
                                    related_name='issued_contracts')
    issued_at   = models.DateTimeField(auto_now_add=True)
    expires_at  = models.DateField(null=True, blank=True)

    class Meta:
        app_label = 'contracts'
        db_table  = 'member_contracts'
        ordering  = ['-issued_at']
        indexes   = [
            models.Index(fields=['member', 'status']),
        ]

    def __str__(self):
        return f"{self.member.full_name} — {self.template.name} ({self.status})"
