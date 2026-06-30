from rest_framework import serializers
from .models import FitnessMeasurement


class FitnessMeasurementSerializer(serializers.ModelSerializer):
    member_name     = serializers.CharField(source='member.full_name', read_only=True)
    recorded_by_name = serializers.CharField(source='recorded_by.full_name', read_only=True)

    class Meta:
        model  = FitnessMeasurement
        fields = [
            'id', 'member', 'member_name', 'recorded_by', 'recorded_by_name',
            'date',
            'weight_kg', 'height_cm', 'body_fat_pct', 'muscle_mass_kg', 'bmi',
            'chest_cm', 'waist_cm', 'hips_cm', 'arm_cm', 'thigh_cm',
            'resting_hr_bpm', 'blood_pressure',
            'notes', 'created_at',
        ]
        read_only_fields = ['id', 'bmi', 'created_at', 'member_name', 'recorded_by_name']
