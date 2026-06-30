"""
AtlasCore — Sessions App Models
TrainingSession, TrainerMemberAssignment
"""
import uuid
from django.db import models
from django.utils.translation import gettext_lazy as _


class TrainerMemberAssignment(models.Model):
    """
    Assigns an ACTIVE member to a specific trainer (TENANT_STAFF user).
    """
    id         = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    trainer    = models.ForeignKey('core.User', on_delete=models.CASCADE, related_name='trainer_assignments',
                                   limit_choices_to={'role': 'TENANT_STAFF'})
    member     = models.ForeignKey('members.Member', on_delete=models.CASCADE, related_name='trainer_assignments')
    assigned_at = models.DateTimeField(auto_now_add=True)
    notes      = models.TextField(blank=True)

    class Meta:
        app_label        = 'gym_sessions'
        db_table         = 'trainer_member_assignments'
        unique_together  = [['trainer', 'member']]
        ordering         = ['-assigned_at']

    def __str__(self):
        return f"{self.trainer.full_name} → {self.member.full_name}"


class TrainingSession(models.Model):
    """
    A single training session run by a trainer for one or more members.
    """
    class Status(models.TextChoices):
        SCHEDULED = 'SCHEDULED', _('Scheduled')
        COMPLETED = 'COMPLETED', _('Completed')
        CANCELLED = 'CANCELLED', _('Cancelled')

    id          = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    trainer     = models.ForeignKey('core.User', on_delete=models.CASCADE, related_name='training_sessions',
                                    limit_choices_to={'role': 'TENANT_STAFF'})
    title       = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    date        = models.DateField(db_index=True)
    start_time  = models.TimeField()
    end_time    = models.TimeField()
    location    = models.CharField(max_length=255, blank=True)
    members     = models.ManyToManyField('members.Member', related_name='training_sessions', blank=True)
    status      = models.CharField(max_length=20, choices=Status.choices,
                                   default=Status.SCHEDULED, db_index=True)
    created_at  = models.DateTimeField(auto_now_add=True)
    updated_at  = models.DateTimeField(auto_now=True)

    class Meta:
        app_label = 'gym_sessions'
        db_table  = 'training_sessions'
        ordering  = ['date', 'start_time']
        indexes   = [
            models.Index(fields=['trainer', 'date']),
            models.Index(fields=['status', 'date']),
        ]

    def __str__(self):
        return f"{self.title} — {self.date}"
