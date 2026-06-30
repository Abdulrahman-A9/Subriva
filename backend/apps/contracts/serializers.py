from rest_framework import serializers
from .models import ContractTemplate, MemberContract
from django.utils import timezone


class ContractTemplateSerializer(serializers.ModelSerializer):
    class Meta:
        model  = ContractTemplate
        fields = ['id', 'name', 'title', 'body', 'is_default', 'is_active', 'created_at']
        read_only_fields = ['id', 'created_at']


class MemberContractSerializer(serializers.ModelSerializer):
    member_name   = serializers.CharField(source='member.full_name', read_only=True)
    template_name = serializers.CharField(source='template.name', read_only=True)
    contract_title = serializers.CharField(source='template.title', read_only=True)

    class Meta:
        model  = MemberContract
        fields = ['id', 'template', 'template_name', 'contract_title',
                  'member', 'member_name', 'membership',
                  'rendered_body', 'status', 'signed_at',
                  'signature', 'issued_at', 'expires_at']
        read_only_fields = ['id', 'issued_at', 'signed_at',
                            'member_name', 'template_name', 'contract_title']


class ContractIssueSerializer(serializers.Serializer):
    """Issue (create) a contract for a member from a template."""
    template   = serializers.UUIDField()
    member     = serializers.UUIDField()
    membership = serializers.UUIDField(required=False, allow_null=True)
    expires_at = serializers.DateField(required=False, allow_null=True)

    def create(self, validated_data):
        from .models import ContractTemplate, MemberContract
        from apps.members.models import Member, Membership

        template   = ContractTemplate.objects.get(pk=validated_data['template'])
        member     = Member.objects.get(pk=validated_data['member'])
        membership = None
        if validated_data.get('membership'):
            membership = Membership.objects.filter(pk=validated_data['membership']).first()

        # Render variables
        ctx = {
            'member_name': member.full_name,
            'plan_name':   membership.plan.name if membership else '—',
            'start_date':  str(membership.start_date) if membership else '—',
            'end_date':    str(membership.end_date) if membership else '—',
            'price':       str(membership.price_paid) if membership else '—',
        }
        rendered = template.body
        for key, val in ctx.items():
            rendered = rendered.replace('{{' + key + '}}', val)

        contract = MemberContract.objects.create(
            template=template,
            member=member,
            membership=membership,
            rendered_body=rendered,
            expires_at=validated_data.get('expires_at'),
            created_by=self.context['request'].user,
        )
        return contract


class ContractSignSerializer(serializers.Serializer):
    """Sign a contract"""
    signature = serializers.CharField(help_text="base64 PNG data URL")

    def update(self, instance, validated_data):
        instance.signature   = validated_data['signature']
        instance.status      = MemberContract.Status.SIGNED
        instance.signed_at   = timezone.now()
        ip = self.context['request'].META.get('REMOTE_ADDR')
        instance.signature_ip = ip
        instance.save()
        return instance
