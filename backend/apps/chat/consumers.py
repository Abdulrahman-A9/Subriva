import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.utils import timezone


class ChatConsumer(AsyncWebsocketConsumer):
    """
    WebSocket consumer for real-time chat.
    URL: ws://<host>/ws/chat/<room_id>/
    """

    async def connect(self):
        self.room_id = self.scope['url_route']['kwargs']['room_id']
        self.group_name = f'chat_{self.room_id}'
        self.user = self.scope.get('user')

        # Reject unauthenticated connections
        if not self.user or not self.user.is_authenticated:
            await self.close(code=4001)
            return

        # Verify user is a member of this room
        is_member = await self._is_member()
        if not is_member:
            await self.close(code=4003)
            return

        # Join channel group
        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()

        # Let others know someone connected
        await self.channel_layer.group_send(
            self.group_name,
            {
                'type': 'user_status',
                'user_id': str(self.user.id),
                'status': 'online',
            }
        )

    async def disconnect(self, close_code):
        if hasattr(self, 'group_name'):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def receive(self, text_data):
        try:
            data = json.loads(text_data)
        except json.JSONDecodeError:
            return

        msg_type = data.get('type', 'message')

        if msg_type == 'message':
            content = data.get('content', '').strip()
            if not content:
                return

            # Save to DB
            message = await self._save_message(content)

            # Broadcast to group
            await self.channel_layer.group_send(
                self.group_name,
                {
                    'type': 'chat_message',
                    'message': {
                        'id': str(message.id),
                        'room': str(self.room_id),
                        'sender_id': str(self.user.id),
                        'sender_name': await self._get_sender_name(),
                        'content': content,
                        'message_type': 'TEXT',
                        'created_at': message.created_at.isoformat(),
                    }
                }
            )

        elif msg_type == 'mark_read':
            await self._mark_read()

        elif msg_type == 'typing':
            await self.channel_layer.group_send(
                self.group_name,
                {
                    'type': 'typing_indicator',
                    'user_id': str(self.user.id),
                    'sender_name': await self._get_sender_name(),
                    'is_typing': data.get('is_typing', False),
                }
            )

    # ── Handlers for group messages ──────────────────────────────────────────

    async def chat_message(self, event):
        await self.send(text_data=json.dumps({
            'type': 'message',
            **event['message'],
        }))

    async def typing_indicator(self, event):
        # Don't send typing indicator back to the sender
        if event['user_id'] != str(self.user.id):
            await self.send(text_data=json.dumps({
                'type': 'typing',
                'user_id': event['user_id'],
                'sender_name': event['sender_name'],
                'is_typing': event['is_typing'],
            }))

    async def user_status(self, event):
        if event['user_id'] != str(self.user.id):
            await self.send(text_data=json.dumps({
                'type': 'user_status',
                'user_id': event['user_id'],
                'status': event['status'],
            }))

    # ── DB helpers ───────────────────────────────────────────────────────────

    @database_sync_to_async
    def _is_member(self):
        from .models import RoomMembership
        return RoomMembership.objects.filter(
            room_id=self.room_id, user=self.user
        ).exists()

    @database_sync_to_async
    def _save_message(self, content):
        from .models import Message, ChatRoom
        msg = Message.objects.create(
            room_id=self.room_id,
            sender=self.user,
            content=content,
            message_type='TEXT',
        )
        # Update room updated_at
        ChatRoom.objects.filter(pk=self.room_id).update(updated_at=timezone.now())
        return msg

    @database_sync_to_async
    def _get_sender_name(self):
        full = f'{self.user.first_name} {self.user.last_name}'.strip()
        return full or self.user.email

    @database_sync_to_async
    def _mark_read(self):
        from .models import RoomMembership
        RoomMembership.objects.filter(
            room_id=self.room_id, user=self.user
        ).update(last_read_at=timezone.now())
