from django.urls import path
from . import views

app_name = 'reports'

urlpatterns = [
    path('summary/',    views.DashboardSummaryView.as_view(),  name='summary'),
    path('revenue/',    views.RevenueReportView.as_view(),     name='revenue'),
    path('attendance/', views.AttendanceReportView.as_view(),  name='attendance'),
    path('retention/',  views.MemberRetentionView.as_view(),   name='retention'),
]
