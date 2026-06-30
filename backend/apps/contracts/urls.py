from django.urls import path
from .views import (
    ContractTemplateListView, ContractTemplateDetailView,
    MemberContractListView, MemberContractDetailView, ContractSignView,
)

urlpatterns = [
    path('templates/',            ContractTemplateListView.as_view()),
    path('templates/<uuid:pk>/', ContractTemplateDetailView.as_view()),
    path('',                     MemberContractListView.as_view()),
    path('<uuid:pk>/',           MemberContractDetailView.as_view()),
    path('<uuid:pk>/sign/',      ContractSignView.as_view()),
]
