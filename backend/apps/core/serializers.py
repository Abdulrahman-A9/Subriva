"""Core serializers"""
from rest_framework import serializers
from .models import Notification, AuditLog


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = [
            'id', 'notification_type', 'title', 'message',
            'is_read', 'action_url', 'metadata',
            'created_at', 'read_at',
        ]
        read_only_fields = ['id', 'created_at', 'read_at']


class AuditLogSerializer(serializers.ModelSerializer):
    user_email = serializers.CharField(source='user.email', read_only=True)

    class Meta:
        model = AuditLog
        fields = [
            'id', 'action', 'model_name', 'object_id',
            'description', 'user_email',
            'ip_address', 'created_at',
        ]
        read_only_fields = fields
