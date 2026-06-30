"""Notifications models — Announcement"""
import uuid
from django.db import models


class Announcement(models.Model):
    """Gym-level announcements broadcast to staff and/or members."""

    class Audience(models.TextChoices):
        ALL     = 'ALL',     'الكل'
        STAFF   = 'STAFF',   'الموظفون'
        MEMBERS = 'MEMBERS', 'الأعضاء'

    class Priority(models.TextChoices):
        LOW    = 'LOW',    'منخفض'
        NORMAL = 'NORMAL', 'عادي'
        HIGH   = 'HIGH',   'عاجل'

    id         = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title      = models.CharField(max_length=255)
    body       = models.TextField()
    audience   = models.CharField(max_length=10, choices=Audience.choices, default=Audience.ALL)
    priority   = models.CharField(max_length=10, choices=Priority.choices, default=Priority.NORMAL)
    is_active  = models.BooleanField(default=True)
    starts_at  = models.DateTimeField(auto_now_add=True)
    ends_at    = models.DateTimeField(null=True, blank=True)
    created_by = models.ForeignKey(
        'core.User', on_delete=models.SET_NULL, null=True, related_name='announcements'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.title
