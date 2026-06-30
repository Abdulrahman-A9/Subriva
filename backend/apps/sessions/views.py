from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.shortcuts import get_object_or_404
from .models import TrainingSession, TrainerMemberAssignment
from .serializers import (
    TrainingSessionSerializer, TrainingSessionCreateSerializer,
    TrainerMemberAssignmentSerializer,
)
from apps.core.pagination import StandardResultsPagination


class TrainingSessionListView(APIView):
    """GET /api/v1/sessions/ — list sessions, POST — create"""

    def get(self, request):
        qs = TrainingSession.objects.prefetch_related('members').select_related('trainer')
        # Filter by trainer if requested
        trainer_id = request.query_params.get('trainer')
        if trainer_id:
            qs = qs.filter(trainer_id=trainer_id)
        # Filter by status
        st = request.query_params.get('status')
        if st:
            qs = qs.filter(status=st)
        # Filter by date range
        date_from = request.query_params.get('date_from')
        date_to   = request.query_params.get('date_to')
        if date_from:
            qs = qs.filter(date__gte=date_from)
        if date_to:
            qs = qs.filter(date__lte=date_to)

        paginator = StandardResultsPagination()
        page = paginator.paginate_queryset(qs, request)
        serializer = TrainingSessionSerializer(page, many=True)
        return paginator.get_paginated_response(serializer.data)

    def post(self, request):
        # Auto-assign trainer to current user if TENANT_STAFF
        data = request.data.copy()
        if not data.get('trainer') and hasattr(request.user, 'id'):
            data['trainer'] = str(request.user.id)
        serializer = TrainingSessionCreateSerializer(data=data)
        if serializer.is_valid():
            session = serializer.save()
            return Response(TrainingSessionSerializer(session).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class TrainingSessionDetailView(APIView):
    """GET/PATCH/DELETE /api/v1/sessions/<id>/"""

    def get_object(self, pk):
        return get_object_or_404(
            TrainingSession.objects.prefetch_related('members').select_related('trainer'),
            pk=pk
        )

    def get(self, request, pk):
        return Response(TrainingSessionSerializer(self.get_object(pk)).data)

    def patch(self, request, pk):
        session    = self.get_object(pk)
        serializer = TrainingSessionCreateSerializer(session, data=request.data, partial=True)
        if serializer.is_valid():
            session = serializer.save()
            return Response(TrainingSessionSerializer(session).data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        self.get_object(pk).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class SessionStatusView(APIView):
    """POST /api/v1/sessions/<id>/complete|cancel/"""

    def post(self, request, pk, action):
        session = get_object_or_404(TrainingSession, pk=pk)
        if action == 'complete':
            session.status = TrainingSession.Status.COMPLETED
        elif action == 'cancel':
            session.status = TrainingSession.Status.CANCELLED
        else:
            return Response({'error': 'Invalid action'}, status=status.HTTP_400_BAD_REQUEST)
        session.save(update_fields=['status'])
        return Response(TrainingSessionSerializer(session).data)


class TrainerAssignmentListView(APIView):
    """GET /api/v1/sessions/assignments/ — list, POST — assign"""

    def get(self, request):
        qs = TrainerMemberAssignment.objects.select_related('trainer', 'member')
        trainer_id = request.query_params.get('trainer')
        if trainer_id:
            qs = qs.filter(trainer_id=trainer_id)
        return Response(TrainerMemberAssignmentSerializer(qs, many=True).data)

    def post(self, request):
        serializer = TrainerMemberAssignmentSerializer(data=request.data)
        if serializer.is_valid():
            assignment = serializer.save()
            return Response(TrainerMemberAssignmentSerializer(assignment).data,
                            status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class TrainerAssignmentDetailView(APIView):
    """DELETE /api/v1/sessions/assignments/<id>/"""

    def delete(self, request, pk):
        get_object_or_404(TrainerMemberAssignment, pk=pk).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
