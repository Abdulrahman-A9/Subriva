from django.urls import path
from .views import MemberMeasurementListView, MeasurementDetailView, MyMeasurementsView

urlpatterns = [
    path('me/',                      MyMeasurementsView.as_view()),
    path('members/<uuid:member_id>/', MemberMeasurementListView.as_view()),
    path('<uuid:pk>/',               MeasurementDetailView.as_view()),
]
