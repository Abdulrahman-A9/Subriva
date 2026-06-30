"""Members serializers"""
from rest_framework import serializers
from .models import Member, Membership, Attendance, MemberFreeze


class MemberSerializer(serializers.ModelSerializer):
    full_name = serializers.ReadOnlyField()
    active_membership = serializers.SerializerMethodField()

    class Meta:
        model = Member
        exclude = ['tenant']
        read_only_fields = ['id', 'member_number', 'created_at', 'updated_at']

    def get_active_membership(self, obj):
        mem = obj.active_membership
        if mem:
            return {
                'id': str(mem.id),
                'plan': mem.plan.name,
                'end_date': mem.end_date,
                'days_remaining': mem.days_remaining,
                'status': mem.status,
            }
        return None


class MemberCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Member
        exclude = ['tenant', 'member_number', 'status']
        read_only_fields = ['id', 'created_at']


class MembershipSerializer(serializers.ModelSerializer):
    member_name = serializers.CharField(source='member.full_name', read_only=True)
    plan_name   = serializers.CharField(source='plan.name', read_only=True)
    days_remaining = serializers.ReadOnlyField()

    class Meta:
        model = Membership
        exclude = ['tenant']
        read_only_fields = ['id', 'created_at', 'updated_at', 'created_by']


class AttendanceSerializer(serializers.ModelSerializer):
    member_name    = serializers.CharField(source='member.full_name', read_only=True)
    duration_minutes = serializers.ReadOnlyField()

    class Meta:
        model = Attendance
        exclude = ['tenant']
        read_only_fields = ['id', 'recorded_by']


class CheckInSerializer(serializers.Serializer):
    member_id = serializers.UUIDField()
    method    = serializers.ChoiceField(choices=Attendance.CheckInMethod.choices, default='MANUAL')
    branch_id = serializers.UUIDField(required=False, allow_null=True)
    notes     = serializers.CharField(required=False, allow_blank=True)


class MemberFreezeSerializer(serializers.ModelSerializer):
    class Meta:
        model = MemberFreeze
        exclude = ['tenant', 'approved_by']
        read_only_fields = ['id', 'created_at']
