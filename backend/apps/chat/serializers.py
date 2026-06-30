from rest_framework import serializers
from .models import ChatRoom, Message, RoomMembership
from django.contrib.auth import get_user_model

User = get_user_model()


class MessageSenderSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'email', 'full_name', 'role']

    def get_full_name(self, obj):
        return f'{obj.first_name} {obj.last_name}'.strip() or obj.email


class MessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.SerializerMethodField()
    sender_id = serializers.SerializerMethodField()

    class Meta:
        model = Message
        fields = [
            'id', 'room', 'sender_id', 'sender_name',
            'content', 'message_type', 'file_url',
            'is_deleted', 'created_at',
        ]
        read_only_fields = ['id', 'sender_id', 'sender_name', 'created_at']

    def get_sender_name(self, obj):
        if obj.sender:
            full = f'{obj.sender.first_name} {obj.sender.last_name}'.strip()
            return full or obj.sender.email
        return 'Unknown'

    def get_sender_id(self, obj):
        return str(obj.sender_id) if obj.sender_id else None


class RoomMemberSerializer(serializers.ModelSerializer):
    user_id = serializers.UUIDField(source='user.id')
    full_name = serializers.SerializerMethodField()
    email = serializers.EmailField(source='user.email')
    role = serializers.CharField(source='user.role')

    class Meta:
        model = RoomMembership
        fields = ['user_id', 'full_name', 'email', 'role', 'joined_at', 'last_read_at', 'is_admin']

    def get_full_name(self, obj):
        n = f'{obj.user.first_name} {obj.user.last_name}'.strip()
        return n or obj.user.email


class ChatRoomSerializer(serializers.ModelSerializer):
    members_info = RoomMemberSerializer(source='roommembership_set', many=True, read_only=True)
    last_message = serializers.SerializerMethodField()
    unread_count = serializers.SerializerMethodField()
    member_ids = serializers.ListField(
        child=serializers.UUIDField(), write_only=True, required=False
    )

    class Meta:
        model = ChatRoom
        fields = [
            'id', 'name', 'room_type',
            'members_info', 'last_message', 'unread_count',
            'created_at', 'updated_at', 'member_ids',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_last_message(self, obj):
        msg = obj.messages.filter(is_deleted=False).order_by('-created_at').first()
        if msg:
            return {
                'id': str(msg.id),
                'content': msg.content if msg.message_type == 'TEXT' else f'[{msg.message_type}]',
                'sender_name': f'{msg.sender.first_name} {msg.sender.last_name}'.strip() if msg.sender else 'Unknown',
                'created_at': msg.created_at.isoformat(),
            }
        return None

    def get_unread_count(self, obj):
        request = self.context.get('request')
        if not request:
            return 0
        membership = obj.roommembership_set.filter(user=request.user).first()
        if not membership or not membership.last_read_at:
            return obj.messages.filter(is_deleted=False).count()
        return obj.messages.filter(
            created_at__gt=membership.last_read_at,
            is_deleted=False
        ).exclude(sender=request.user).count()

    def create(self, validated_data):
        member_ids = validated_data.pop('member_ids', [])
        request = self.context['request']
        room = ChatRoom.objects.create(**validated_data, created_by=request.user)
        # Add creator as admin member
        RoomMembership.objects.create(user=request.user, room=room, is_admin=True)
        # Add other members
        for uid in member_ids:
            try:
                user = User.objects.get(pk=uid)
                if user != request.user:
                    RoomMembership.objects.get_or_create(user=user, room=room)
            except User.DoesNotExist:
                pass
        return room
