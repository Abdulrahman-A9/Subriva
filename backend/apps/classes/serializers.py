from rest_framework import serializers
from .models import GymClass, ClassSchedule, ClassBooking
from django.utils import timezone


class GymClassSerializer(serializers.ModelSerializer):
    instructor_display = serializers.SerializerMethodField()
    upcoming_count = serializers.SerializerMethodField()

    class Meta:
        model  = GymClass
        fields = ['id', 'name', 'description', 'instructor', 'instructor_display',
                  'instructor_name', 'duration_minutes', 'max_capacity', 'location',
                  'color', 'is_active', 'upcoming_count', 'created_at']
        read_only_fields = ['id', 'created_at']

    def get_instructor_display(self, obj):
        if obj.instructor:
            return obj.instructor.full_name
        return obj.instructor_name or '—'

    def get_upcoming_count(self, obj):
        return obj.schedules.filter(
            date__gte=timezone.now().date(),
            status=ClassSchedule.Status.SCHEDULED
        ).count()


class ClassScheduleSerializer(serializers.ModelSerializer):
    class_name       = serializers.CharField(source='gym_class.name', read_only=True)
    class_color      = serializers.CharField(source='gym_class.color', read_only=True)
    instructor_name  = serializers.SerializerMethodField()
    location         = serializers.CharField(source='gym_class.location', read_only=True)
    booked_count     = serializers.ReadOnlyField()
    available_spots  = serializers.ReadOnlyField()
    duration_minutes = serializers.IntegerField(source='gym_class.duration_minutes', read_only=True)

    class Meta:
        model  = ClassSchedule
        fields = ['id', 'gym_class', 'class_name', 'class_color', 'instructor_name',
                  'location', 'duration_minutes', 'date', 'start_time', 'end_time',
                  'max_capacity', 'booked_count', 'available_spots',
                  'status', 'notes', 'created_at']
        read_only_fields = ['id', 'created_at', 'booked_count', 'available_spots']

    def get_instructor_name(self, obj):
        if obj.gym_class.instructor:
            return obj.gym_class.instructor.full_name
        return obj.gym_class.instructor_name or '—'

    def create(self, validated_data):
        # Copy max_capacity from gym_class if not specified
        if 'max_capacity' not in validated_data:
            validated_data['max_capacity'] = validated_data['gym_class'].max_capacity
        return super().create(validated_data)


class ClassBookingSerializer(serializers.ModelSerializer):
    member_name   = serializers.CharField(source='member.full_name', read_only=True)
    member_number = serializers.CharField(source='member.member_number', read_only=True)
    class_name    = serializers.CharField(source='schedule.gym_class.name', read_only=True)
    schedule_date = serializers.DateField(source='schedule.date', read_only=True)
    schedule_time = serializers.TimeField(source='schedule.start_time', read_only=True)

    class Meta:
        model  = ClassBooking
        fields = ['id', 'schedule', 'member', 'member_name', 'member_number',
                  'class_name', 'schedule_date', 'schedule_time',
                  'status', 'booked_at', 'cancelled_at', 'notes']
        read_only_fields = ['id', 'booked_at', 'cancelled_at',
                            'member_name', 'member_number', 'class_name',
                            'schedule_date', 'schedule_time']

    def validate(self, data):
        schedule = data.get('schedule') or getattr(self.instance, 'schedule', None)
        member   = data.get('member')   or getattr(self.instance, 'member', None)

        if schedule and member and not self.instance:
            # Check for existing booking
            if ClassBooking.objects.filter(schedule=schedule, member=member).exists():
                raise serializers.ValidationError('هذا العضو لديه حجز مسبق في هذه الجلسة.')
            # Check capacity
            if schedule.available_spots <= 0:
                raise serializers.ValidationError('الجلسة ممتلئة، لا تتوفر مقاعد.')
            if schedule.status != ClassSchedule.Status.SCHEDULED:
                raise serializers.ValidationError('لا يمكن الحجز في جلسة غير مجدولة.')
        return data
