from django.urls import path
from .views import (
    GymClassListView, GymClassDetailView,
    ClassScheduleListView, ClassScheduleDetailView, ClassScheduleStatusView,
    ClassBookingListView, ClassBookingDetailView, MyBookingsView,
)

urlpatterns = [
    # Gym class definitions
    path('',                              GymClassListView.as_view()),
    path('<uuid:pk>/',                    GymClassDetailView.as_view()),

    # Schedules (specific occurrences)
    path('schedules/',                    ClassScheduleListView.as_view()),
    path('schedules/<uuid:pk>/',          ClassScheduleDetailView.as_view()),
    path('schedules/<uuid:pk>/<str:action>/', ClassScheduleStatusView.as_view()),

    # Bookings
    path('bookings/',                     ClassBookingListView.as_view()),
    path('bookings/<uuid:pk>/',           ClassBookingDetailView.as_view()),
    path('my-bookings/',                  MyBookingsView.as_view()),
]
