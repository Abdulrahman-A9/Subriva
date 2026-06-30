from rest_framework import serializers
from .models import TrainingSession, TrainerMemberAssignment


class TrainerMemberAssignmentSerializer(serializers.ModelSerializer):
    trainer_name = serializers.CharField(source='trainer.full_name', read_only=True)
    member_name  = serializers.CharField(source='member.full_name', read_only=True)

    class Meta:
        model  = TrainerMemberAssignment
        fields = ['id', 'trainer', 'trainer_name', 'member', 'member_name',
                  'assigned_at', 'notes']
        read_only_fields = ['id', 'assigned_at', 'trainer_name', 'member_name']


class TrainingSessionSerializer(serializers.ModelSerializer):
    trainer_name = serializers.CharField(source='trainer.full_name', read_only=True)
    member_ids   = serializers.SerializerMethodField()
    member_names = serializers.SerializerMethodField()

    class Meta:
        model  = TrainingSession
        fields = ['id', 'trainer', 'trainer_name', 'title', 'description',
                  'date', 'start_time', 'end_time', 'location',
                  'member_ids', 'member_names', 'status', 'created_at']
        read_only_fields = ['id', 'created_at', 'trainer_name', 'member_ids', 'member_names']

    def get_member_ids(self, obj):
        return [str(m.id) for m in obj.members.all()]

    def get_member_names(self, obj):
        return [m.full_name for m in obj.members.all()]


class TrainingSessionCreateSerializer(serializers.ModelSerializer):
    member_ids = serializers.ListField(
        child=serializers.UUIDField(), write_only=True, required=False, default=list
    )

    class Meta:
        model  = TrainingSession
        fields = ['trainer', 'title', 'description', 'date', 'start_time',
                  'end_time', 'location', 'member_ids', 'status']

    def create(self, validated_data):
        member_ids = validated_data.pop('member_ids', [])
        session    = TrainingSession.objects.create(**validated_data)
        if member_ids:
            from apps.members.models import Member
            session.members.set(Member.objects.filter(id__in=member_ids))
        return session

    def update(self, instance, validated_data):
        member_ids = validated_data.pop('member_ids', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        if member_ids is not None:
            from apps.members.models import Member
            instance.members.set(Member.objects.filter(id__in=member_ids))
        return instance
