from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.shortcuts import get_object_or_404
from .models import ProductCategory, Product, Sale
from .serializers import (
    ProductCategorySerializer, ProductSerializer,
    SaleSerializer, SaleCreateSerializer,
)
from apps.core.pagination import StandardResultsPagination


class ProductCategoryListView(APIView):
    def get(self, request):
        qs = ProductCategory.objects.all()
        return Response(ProductCategorySerializer(qs, many=True).data)

    def post(self, request):
        s = ProductCategorySerializer(data=request.data)
        if s.is_valid():
            return Response(ProductCategorySerializer(s.save()).data, status=status.HTTP_201_CREATED)
        return Response(s.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request):
        pk = request.query_params.get('id')
        if pk:
            get_object_or_404(ProductCategory, pk=pk).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ProductListView(APIView):
    def get(self, request):
        qs = Product.objects.select_related('category')
        if request.query_params.get('active') == 'true':
            qs = qs.filter(is_active=True)
        category_id = request.query_params.get('category')
        if category_id:
            qs = qs.filter(category_id=category_id)
        search = request.query_params.get('search', '').strip()
        if search:
            qs = qs.filter(name__icontains=search)
        paginator = StandardResultsPagination()
        page = paginator.paginate_queryset(qs, request)
        return paginator.get_paginated_response(ProductSerializer(page, many=True).data)

    def post(self, request):
        s = ProductSerializer(data=request.data)
        if s.is_valid():
            return Response(ProductSerializer(s.save()).data, status=status.HTTP_201_CREATED)
        return Response(s.errors, status=status.HTTP_400_BAD_REQUEST)


class ProductDetailView(APIView):
    def get_object(self, pk):
        return get_object_or_404(Product.objects.select_related('category'), pk=pk)

    def get(self, request, pk):
        return Response(ProductSerializer(self.get_object(pk)).data)

    def patch(self, request, pk):
        obj = self.get_object(pk)
        s = ProductSerializer(obj, data=request.data, partial=True)
        if s.is_valid():
            return Response(ProductSerializer(s.save()).data)
        return Response(s.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        obj = self.get_object(pk)
        obj.is_active = False
        obj.save(update_fields=['is_active'])
        return Response(status=status.HTTP_204_NO_CONTENT)


class SaleListView(APIView):
    def get(self, request):
        qs = Sale.objects.prefetch_related('items__product').select_related('member', 'cashier')
        member_id = request.query_params.get('member')
        if member_id:
            qs = qs.filter(member_id=member_id)
        date_from = request.query_params.get('date_from')
        date_to   = request.query_params.get('date_to')
        if date_from:
            qs = qs.filter(created_at__date__gte=date_from)
        if date_to:
            qs = qs.filter(created_at__date__lte=date_to)
        paginator = StandardResultsPagination()
        page = paginator.paginate_queryset(qs, request)
        return paginator.get_paginated_response(SaleSerializer(page, many=True).data)

    def post(self, request):
        s = SaleCreateSerializer(data=request.data, context={'request': request})
        if s.is_valid():
            sale = s.save()
            return Response(SaleSerializer(
                Sale.objects.prefetch_related('items__product').select_related('member','cashier').get(pk=sale.pk)
            ).data, status=status.HTTP_201_CREATED)
        return Response(s.errors, status=status.HTTP_400_BAD_REQUEST)


class SaleDetailView(APIView):
    def get_object(self, pk):
        return get_object_or_404(
            Sale.objects.prefetch_related('items__product').select_related('member', 'cashier'),
            pk=pk
        )

    def get(self, request, pk):
        return Response(SaleSerializer(self.get_object(pk)).data)


class PosSummaryView(APIView):
    """GET /api/v1/pos/summary/ — today's sales summary"""
    def get(self, request):
        import datetime
        from django.db.models import Sum, Count
        today = datetime.date.today()
        sales = Sale.objects.filter(created_at__date=today)
        agg = sales.aggregate(
            total_revenue=Sum('total'),
            total_sales=Count('id'),
        )
        return Response({
            'today_revenue': float(agg['total_revenue'] or 0),
            'today_sales':   agg['total_sales'] or 0,
        })
