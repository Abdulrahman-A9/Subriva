"""Members URLs"""
from django.urls import path
from . import views

urlpatterns = [
    # Self (portal — logged-in member sees own data)
    path('me/',              views.MemberSelfView.as_view(),       name='member-self'),

    # Members
    path('',                 views.MemberListCreateView.as_view(), name='member-list'),
    path('<uuid:pk>/',       views.MemberDetailView.as_view(),     name='member-detail'),
    path('<uuid:pk>/freeze/', views.MemberFreezeView.as_view(),    name='member-freeze'),
    path('<uuid:pk>/photo/', views.MemberPhotoUploadView.as_view(), name='member-photo-upload'),

    # Memberships (plans assigned to members)
    path('memberships/',              views.MembershipListCreateView.as_view(), name='membership-list'),
    path('memberships/<uuid:pk>/',    views.MembershipDetailView.as_view(),     name='membership-detail'),

    # Attendance
    path('check-in/',   views.CheckInView.as_view(),       name='check-in'),
    path('check-out/',  views.CheckOutView.as_view(),      name='check-out'),
    path('attendance/', views.AttendanceListView.as_view(), name='attendance-list'),
]
