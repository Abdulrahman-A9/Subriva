from django.urls import path
from .views import (
    ProductCategoryListView,
    ProductListView, ProductDetailView,
    SaleListView, SaleDetailView, PosSummaryView,
)

urlpatterns = [
    path('categories/',         ProductCategoryListView.as_view()),
    path('products/',           ProductListView.as_view()),
    path('products/<uuid:pk>/', ProductDetailView.as_view()),
    path('sales/',              SaleListView.as_view()),
    path('sales/<uuid:pk>/',    SaleDetailView.as_view()),
    path('summary/',            PosSummaryView.as_view()),
]
