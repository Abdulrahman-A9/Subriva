"""Billing URLs"""
from django.urls import path
from . import views

urlpatterns = [
    path('invoices/',                   views.InvoiceListCreateView.as_view(), name='invoice-list'),
    path('invoices/<uuid:pk>/',         views.InvoiceDetailView.as_view(),     name='invoice-detail'),
    path('invoices/<uuid:pk>/pay/',     views.RecordPaymentView.as_view(),     name='record-payment'),
    path('summary/',                    views.BillingSummaryView.as_view(),    name='billing-summary'),
    # ── Coupons ──────────────────────────────────────────────────────────────
    path('coupons/',                    views.CouponListCreateView.as_view(),  name='coupon-list'),
    path('coupons/validate/',           views.CouponValidateView.as_view(),   name='coupon-validate'),
    path('coupons/<uuid:pk>/',          views.CouponDetailView.as_view(),     name='coupon-detail'),
]

