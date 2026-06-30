from django.urls import path
from .views import (
    TrainingSessionListView, TrainingSessionDetailView,
    SessionStatusView, TrainerAssignmentListView, TrainerAssignmentDetailView,
)

urlpatterns = [
    path('',                         TrainingSessionListView.as_view()),
    path('<uuid:pk>/',               TrainingSessionDetailView.as_view()),
    path('<uuid:pk>/<str:action>/',  SessionStatusView.as_view()),
    path('assignments/',             TrainerAssignmentListView.as_view()),
    path('assignments/<uuid:pk>/',   TrainerAssignmentDetailView.as_view()),
]
