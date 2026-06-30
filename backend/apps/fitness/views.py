from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.shortcuts import get_object_or_404
from .models import FitnessMeasurement
from .serializers import FitnessMeasurementSerializer
from apps.core.pagination import StandardResultsPagination


class MemberMeasurementListView(APIView):
    """GET /api/v1/fitness/members/<member_id>/  POST — add"""

    def get(self, request, member_id):
        qs = FitnessMeasurement.objects.filter(member_id=member_id).select_related('recorded_by')
        paginator = StandardResultsPagination()
        page = paginator.paginate_queryset(qs, request)
        return paginator.get_paginated_response(FitnessMeasurementSerializer(page, many=True).data)

    def post(self, request, member_id):
        data = request.data.copy()
        data['member'] = str(member_id)
        if not data.get('recorded_by') and hasattr(request.user, 'id'):
            data['recorded_by'] = str(request.user.id)
        serializer = FitnessMeasurementSerializer(data=data)
        if serializer.is_valid():
            obj = serializer.save()
            return Response(FitnessMeasurementSerializer(obj).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class MeasurementDetailView(APIView):
    """GET/PATCH/DELETE /api/v1/fitness/<id>/"""

    def get_object(self, pk):
        return get_object_or_404(FitnessMeasurement.objects.select_related('recorded_by', 'member'), pk=pk)

    def get(self, request, pk):
        return Response(FitnessMeasurementSerializer(self.get_object(pk)).data)

    def patch(self, request, pk):
        obj = self.get_object(pk)
        serializer = FitnessMeasurementSerializer(obj, data=request.data, partial=True)
        if serializer.is_valid():
            return Response(FitnessMeasurementSerializer(serializer.save()).data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        self.get_object(pk).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class MyMeasurementsView(APIView):
    """GET /api/v1/fitness/me/ — member's own measurements"""

    def get(self, request):
        try:
            member = request.user.member_profile
        except Exception:
            return Response({'results': [], 'pagination': {}})
        qs = FitnessMeasurement.objects.filter(member=member)
        paginator = StandardResultsPagination()
        page = paginator.paginate_queryset(qs, request)
        return paginator.get_paginated_response(FitnessMeasurementSerializer(page, many=True).data)
