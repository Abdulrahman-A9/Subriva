"""Gyms URLs"""
from django.urls import path
from . import views

urlpatterns = [
    path('profile/',          views.GymProfileView.as_view(),               name='gym-profile'),
    path('branches/',         views.BranchListCreateView.as_view(),          name='branch-list'),
    path('branches/<uuid:pk>/', views.BranchDetailView.as_view(),            name='branch-detail'),
    path('plans/',            views.MembershipPlanListCreateView.as_view(),  name='membership-plan-list'),
    path('plans/<uuid:pk>/',  views.MembershipPlanDetailView.as_view(),      name='membership-plan-detail'),
]
