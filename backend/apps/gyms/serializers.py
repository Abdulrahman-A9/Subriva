"""Gyms serializers"""
from rest_framework import serializers
from .models import GymProfile, Branch, MembershipPlan


class GymProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = GymProfile
        exclude = ['tenant']


class BranchSerializer(serializers.ModelSerializer):
    class Meta:
        model = Branch
        exclude = ['tenant']
        read_only_fields = ['id', 'created_at']


class MembershipPlanSerializer(serializers.ModelSerializer):
    duration_display = serializers.SerializerMethodField()

    class Meta:
        model = MembershipPlan
        exclude = ['tenant']
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_duration_display(self, obj):
        return f"{obj.duration_value} {obj.get_duration_unit_display()}"
