"""Authentication URL patterns — schema-per-tenant compatible"""
from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from . import views

app_name = 'authentication'

urlpatterns = [
    # Core auth
    path('login/',          views.LoginView.as_view(),               name='auth-login'),
    path('logout/',         views.LogoutView.as_view(),              name='auth-logout'),
    path('token/refresh/',  TokenRefreshView.as_view(),              name='token-refresh'),

    # Profile
    path('profile/',         views.UserProfileView.as_view(),        name='auth-profile'),
    path('change-password/', views.ChangePasswordView.as_view(),     name='auth-change-password'),

    # 2FA
    path('2fa/setup/',        views.TwoFactorSetupView.as_view(),        name='2fa-setup'),
    path('2fa/disable/',      views.TwoFactorDisableView.as_view(),      name='2fa-disable'),
    path('2fa/verify-login/', views.TwoFactorLoginVerifyView.as_view(),  name='2fa-verify-login'),

    # Device session management (security)
    path('sessions/',                        views.DeviceSessionListView.as_view(),      name='session-list'),
    path('sessions/<uuid:session_id>/revoke/', views.DeviceSessionRevokeView.as_view(), name='session-revoke'),
    path('sessions/revoke-all/',             views.DeviceSessionRevokeAllView.as_view(),name='session-revoke-all'),

    # Staff management
    path('staff/',                       views.StaffListCreateView.as_view(), name='staff-list'),
    path('staff/<uuid:staff_id>/',       views.StaffDetailView.as_view(),     name='staff-detail'),

    # Password reset (public — unauthenticated)
    path('forgot-password/', views.ForgotPasswordView.as_view(), name='forgot-password'),
    path('reset-password/',  views.ResetPasswordView.as_view(),  name='reset-password'),
]

