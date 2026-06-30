"""Notifications views"""
from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from apps.core.models import Notification
from apps.core.permissions import IsTenantAdminOrStaff
from .models import Announcement
from .serializers import AnnouncementSerializer


class NotificationListView(generics.ListAPIView):
    """GET /api/v1/notifications/ — User's notifications"""
    permission_classes = [IsAuthenticated]

    def get_serializer_class(self):
        from apps.core.serializers import NotificationSerializer
        return NotificationSerializer

    def get_queryset(self):
        return Notification.objects.filter(user=self.request.user).order_by('-created_at')


class MarkAllReadView(APIView):
    """POST /api/v1/notifications/mark-all-read/"""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        from django.utils import timezone
        updated = Notification.objects.filter(user=request.user, is_read=False).update(
            is_read=True, read_at=timezone.now()
        )
        return Response({'message': f"{updated} notifications marked as read."})


class NotificationDetailView(APIView):
    """GET/POST /api/v1/notifications/<id>/"""
    permission_classes = [IsAuthenticated]

    def _get_notif(self, pk, user):
        try:
            return Notification.objects.get(id=pk, user=user)
        except Notification.DoesNotExist:
            return None

    def post(self, request, pk):
        notif = self._get_notif(pk, request.user)
        if not notif:
            return Response({'error': {'message': 'Not found.'}}, status=404)
        notif.mark_as_read()
        return Response({'message': 'Marked as read.'})

    def get(self, request, pk):
        notif = self._get_notif(pk, request.user)
        if not notif:
            return Response({'error': {'message': 'Not found.'}}, status=404)
        from apps.core.serializers import NotificationSerializer
        return Response(NotificationSerializer(notif).data)


# ─── Announcements ────────────────────────────────────────────────────────────

class AnnouncementListCreateView(generics.ListCreateAPIView):
    """GET/POST /api/v1/notifications/announcements/"""
    permission_classes = [IsTenantAdminOrStaff]
    serializer_class = AnnouncementSerializer

    def get_queryset(self):
        return Announcement.objects.all()

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class AnnouncementDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET/PATCH/DELETE /api/v1/notifications/announcements/<id>/"""
    permission_classes = [IsTenantAdminOrStaff]
    serializer_class = AnnouncementSerializer

    def get_queryset(self):
        return Announcement.objects.all()
