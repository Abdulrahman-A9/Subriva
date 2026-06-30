"""Gyms views"""
from rest_framework import generics
from apps.core.permissions import IsTenantAdmin, IsTenantAdminOrStaff, IsSameTenant
from .models import GymProfile, Branch, MembershipPlan
from .serializers import GymProfileSerializer, BranchSerializer, MembershipPlanSerializer


class GymProfileView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsTenantAdmin]
    serializer_class = GymProfileSerializer

    def get_object(self):
        profile, _ = GymProfile.objects.get_or_create(id=1)
        return profile


class BranchListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsTenantAdminOrStaff]
    serializer_class = BranchSerializer

    def get_queryset(self):
        return Branch.objects.filter(is_active=True)

    def perform_create(self, serializer):
        serializer.save()


class BranchDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsTenantAdmin, IsSameTenant]
    serializer_class = BranchSerializer

    def get_queryset(self):
        return Branch.objects.all()


class MembershipPlanListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsTenantAdminOrStaff]
    serializer_class = MembershipPlanSerializer

    def get_queryset(self):
        return MembershipPlan.objects.filter(is_active=True)

    def perform_create(self, serializer):
        serializer.save()


class MembershipPlanDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsTenantAdmin, IsSameTenant]
    serializer_class = MembershipPlanSerializer

    def get_queryset(self):
        return MembershipPlan.objects.all()
