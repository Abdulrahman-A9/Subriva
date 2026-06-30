from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.utils import timezone
from django.db.models import Q

from .models import ChatRoom, Message, RoomMembership
from .serializers import ChatRoomSerializer, MessageSerializer


class ChatRoomViewSet(viewsets.ModelViewSet):
    """
    CRUD for chat rooms.
    GET    /api/v1/chat/rooms/           — list my rooms
    POST   /api/v1/chat/rooms/           — create room
    GET    /api/v1/chat/rooms/{id}/      — room detail
    DELETE /api/v1/chat/rooms/{id}/      — leave room
    POST   /api/v1/chat/rooms/{id}/mark_read/  — mark all read
    POST   /api/v1/chat/rooms/{id}/add_member/ — add member
    """
    permission_classes = [IsAuthenticated]
    serializer_class = ChatRoomSerializer
    pagination_class = None  # return flat list — easier for frontend

    def get_queryset(self):
        return ChatRoom.objects.filter(
            members=self.request.user
        ).prefetch_related('roommembership_set__user', 'messages').distinct()

    def perform_create(self, serializer):
        serializer.save()

    @action(detail=True, methods=['post'])
    def mark_read(self, request, pk=None):
        room = self.get_object()
        RoomMembership.objects.filter(user=request.user, room=room).update(
            last_read_at=timezone.now()
        )
        return Response({'status': 'marked_read'})

    @action(detail=True, methods=['post'])
    def add_member(self, request, pk=None):
        room = self.get_object()
        # Only room admin can add members
        membership = RoomMembership.objects.filter(user=request.user, room=room).first()
        if not membership or not membership.is_admin:
            return Response({'error': 'Permission denied'}, status=status.HTTP_403_FORBIDDEN)

        user_id = request.data.get('user_id')
        if not user_id:
            return Response({'error': 'user_id required'}, status=status.HTTP_400_BAD_REQUEST)

        from django.contrib.auth import get_user_model
        User = get_user_model()
        try:
            user = User.objects.get(pk=user_id)
            RoomMembership.objects.get_or_create(user=user, room=room)
            return Response({'status': 'added'})
        except User.DoesNotExist:
            return Response({'error': 'User not found'}, status=status.HTTP_404_NOT_FOUND)

    @action(detail=False, methods=['post'])
    def direct(self, request):
        """Get or create a direct message room between two users."""
        other_user_id = request.data.get('user_id')
        if not other_user_id:
            return Response({'error': 'user_id required'}, status=status.HTTP_400_BAD_REQUEST)

        from django.contrib.auth import get_user_model
        User = get_user_model()
        try:
            other_user = User.objects.get(pk=other_user_id)
        except User.DoesNotExist:
            return Response({'error': 'User not found'}, status=status.HTTP_404_NOT_FOUND)

        # Find existing DM room between the two users
        existing = ChatRoom.objects.filter(
            room_type='DIRECT',
            members=request.user
        ).filter(members=other_user).first()

        if existing:
            serializer = self.get_serializer(existing)
            return Response(serializer.data)

        # Create new DM room
        other_name = f'{other_user.first_name} {other_user.last_name}'.strip() or other_user.email
        room = ChatRoom.objects.create(
            name=other_name,
            room_type='DIRECT',
            created_by=request.user,
        )
        RoomMembership.objects.create(user=request.user, room=room, is_admin=True)
        RoomMembership.objects.create(user=other_user, room=room)
        serializer = self.get_serializer(room)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class MessageViewSet(viewsets.ReadOnlyModelViewSet):
    """
    GET  /api/v1/chat/messages/?room=<room_id>   — list messages in a room
    """
    permission_classes = [IsAuthenticated]
    serializer_class = MessageSerializer
    pagination_class = None  # flat list for WebSocket simplicity

    def get_queryset(self):
        room_id = self.request.query_params.get('room')
        if not room_id:
            return Message.objects.none()

        # Ensure user is a member of the room
        is_member = RoomMembership.objects.filter(
            room_id=room_id, user=self.request.user
        ).exists()
        if not is_member:
            return Message.objects.none()

        return Message.objects.filter(
            room_id=room_id,
            is_deleted=False
        ).select_related('sender').order_by('created_at')
