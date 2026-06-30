"""
AtlasCore — Classes App Models
GymClass (definition), ClassSchedule (occurrence), ClassBooking
"""
import uuid
from django.db import models
from django.utils.translation import gettext_lazy as _


class GymClass(models.Model):
    """
    A class type offered by the gym (e.g. Yoga, CrossFit, Pilates).
    This is the template — actual sessions come from ClassSchedule.
    """
    id          = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name        = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    instructor  = models.ForeignKey('core.User', on_delete=models.SET_NULL, null=True, blank=True,
                                    related_name='instructed_classes')
    instructor_name = models.CharField(max_length=255, blank=True,
                                       help_text="Fallback name if no user account")
    duration_minutes = models.PositiveIntegerField(default=60)
    max_capacity     = models.PositiveIntegerField(default=20)
    location         = models.CharField(max_length=255, blank=True, help_text="قاعة / استوديو")
    color            = models.CharField(max_length=7, default='#6366f1',
                                        help_text="Hex color for calendar display")
    is_active  = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        app_label = 'classes'
        db_table  = 'gym_classes'
        ordering  = ['name']

    def __str__(self):
        return self.name


class ClassSchedule(models.Model):
    """
    A specific scheduled occurrence of a GymClass.
    """
    class Status(models.TextChoices):
        SCHEDULED = 'SCHEDULED', _('Scheduled')
        COMPLETED = 'COMPLETED', _('Completed')
        CANCELLED = 'CANCELLED', _('Cancelled')

    id          = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    gym_class   = models.ForeignKey(GymClass, on_delete=models.CASCADE, related_name='schedules')
    date        = models.DateField(db_index=True)
    start_time  = models.TimeField()
    end_time    = models.TimeField()
    max_capacity = models.PositiveIntegerField()        # copied from GymClass at creation
    status      = models.CharField(max_length=20, choices=Status.choices,
                                   default=Status.SCHEDULED, db_index=True)
    notes       = models.TextField(blank=True)
    created_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        app_label = 'classes'
        db_table  = 'class_schedules'
        ordering  = ['date', 'start_time']
        indexes   = [
            models.Index(fields=['date', 'status']),
            models.Index(fields=['gym_class', 'date']),
        ]

    def __str__(self):
        return f"{self.gym_class.name} — {self.date} {self.start_time}"

    @property
    def booked_count(self):
        return self.bookings.filter(status=ClassBooking.Status.CONFIRMED).count()

    @property
    def available_spots(self):
        return max(0, self.max_capacity - self.booked_count)


class ClassBooking(models.Model):
    """
    A member's booking/reservation for a specific ClassSchedule.
    """
    class Status(models.TextChoices):
        CONFIRMED = 'CONFIRMED', _('Confirmed')
        CANCELLED = 'CANCELLED', _('Cancelled')
        ATTENDED  = 'ATTENDED',  _('Attended')
        NO_SHOW   = 'NO_SHOW',   _('No Show')

    id       = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    schedule = models.ForeignKey(ClassSchedule, on_delete=models.CASCADE, related_name='bookings')
    member   = models.ForeignKey('members.Member', on_delete=models.CASCADE, related_name='class_bookings')
    status   = models.CharField(max_length=20, choices=Status.choices,
                                default=Status.CONFIRMED, db_index=True)
    booked_at    = models.DateTimeField(auto_now_add=True)
    cancelled_at = models.DateTimeField(null=True, blank=True)
    notes        = models.TextField(blank=True)

    class Meta:
        app_label       = 'classes'
        db_table        = 'class_bookings'
        unique_together = [['schedule', 'member']]
        ordering        = ['-booked_at']
        indexes         = [
            models.Index(fields=['member', 'status']),
            models.Index(fields=['schedule', 'status']),
        ]

    def __str__(self):
        return f"{self.member.full_name} → {self.schedule}"
