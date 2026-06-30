"""
AtlasCore — Fitness App Models
FitnessMeasurement — body composition tracking per member
"""
import uuid
from django.db import models
from django.utils.translation import gettext_lazy as _


class FitnessMeasurement(models.Model):
    """
    A body measurement snapshot for a member.
    Recorded by staff (trainer/owner) at regular intervals.
    """
    id     = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    member = models.ForeignKey('members.Member', on_delete=models.CASCADE,
                               related_name='measurements')
    recorded_by = models.ForeignKey('core.User', on_delete=models.SET_NULL, null=True, blank=True,
                                    related_name='recorded_measurements')

    # Date of measurement
    date = models.DateField(db_index=True)

    # Body Composition
    weight_kg      = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True, help_text="الوزن (كغ)")
    height_cm      = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True, help_text="الطول (سم)")
    body_fat_pct   = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True, help_text="نسبة الدهون %")
    muscle_mass_kg = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True, help_text="كتلة العضلات (كغ)")
    bmi            = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True, help_text="مؤشر كتلة الجسم")

    # Circumference (cm)
    chest_cm    = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True, help_text="الصدر (سم)")
    waist_cm    = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True, help_text="الخصر (سم)")
    hips_cm     = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True, help_text="الأرداف (سم)")
    arm_cm      = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True, help_text="الذراع (سم)")
    thigh_cm    = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True, help_text="الفخذ (سم)")

    # Performance
    resting_hr_bpm  = models.PositiveIntegerField(null=True, blank=True, help_text="معدل ضربات القلب أثناء الراحة")
    blood_pressure   = models.CharField(max_length=20, blank=True, help_text="ضغط الدم (120/80)")

    # General notes
    notes = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        app_label = 'fitness'
        db_table  = 'fitness_measurements'
        ordering  = ['-date']
        indexes   = [
            models.Index(fields=['member', 'date']),
        ]

    def __str__(self):
        return f"{self.member.full_name} — {self.date}"

    def save(self, *args, **kwargs):
        # Auto-calculate BMI if weight and height are set
        if self.weight_kg and self.height_cm and not self.bmi:
            h_m = float(self.height_cm) / 100
            self.bmi = round(float(self.weight_kg) / (h_m * h_m), 2)
        super().save(*args, **kwargs)
