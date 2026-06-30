"""Notifications URLs"""
from django.urls import path
from . import views

urlpatterns = [
    # User notifications
    path('',                        views.NotificationListView.as_view(),   name='notification-list'),
    path('mark-all-read/',          views.MarkAllReadView.as_view(),        name='mark-all-read'),
    path('<uuid:pk>/',              views.NotificationDetailView.as_view(), name='notification-detail'),
    path('<uuid:pk>/read/',         views.NotificationDetailView.as_view(), name='notification-read'),

    # Gym announcements
    path('announcements/',          views.AnnouncementListCreateView.as_view(),  name='announcement-list'),
    path('announcements/<uuid:pk>/', views.AnnouncementDetailView.as_view(),     name='announcement-detail'),
]
