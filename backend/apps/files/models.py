"""
apps/files/models.py

Per-tenant file metadata.  The actual bytes live in S3 (or MinIO) under
key:  {tenant.storage_prefix}/{relative_path}
This model stores metadata only — NO raw bytes in Postgres.
"""

import uuid
from django.db import models
from django.conf import settings


class TenantFile(models.Model):
    FILE_TYPES = [
        ('DOCUMENT', 'Document'),
        ('IMAGE',    'Image'),
        ('VIDEO',    'Video'),
        ('AUDIO',    'Audio'),
        ('OTHER',    'Other'),
    ]
    CONTEXT_TYPES = [
        ('MEMBER',    'Member attachment'),
        ('INVOICE',   'Invoice / billing'),
        ('REPORT',    'Report export'),
        ('GENERAL',   'General'),
    ]

    id            = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    # Relative path inside the tenant's S3 prefix (e.g. "members/42/profile.jpg")
    relative_path = models.CharField(max_length=512)
    original_name = models.CharField(max_length=255)
    file_type     = models.CharField(max_length=16, choices=FILE_TYPES, default='OTHER')
    context_type  = models.CharField(max_length=16, choices=CONTEXT_TYPES, default='GENERAL')
    # Optional FK to a member / invoice (nullable to keep model generic)
    context_id    = models.UUIDField(null=True, blank=True, db_index=True)
    size_bytes    = models.PositiveBigIntegerField(default=0)
    mime_type     = models.CharField(max_length=128, blank=True)
    uploaded_by   = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True, related_name='uploaded_files'
    )
    created_at    = models.DateTimeField(auto_now_add=True)
    is_deleted    = models.BooleanField(default=False)
    deleted_at    = models.DateTimeField(null=True, blank=True)

    class Meta:
        app_label   = 'files'
        ordering    = ['-created_at']
        indexes     = [
            models.Index(fields=['context_type', 'context_id']),
            models.Index(fields=['is_deleted', 'created_at']),
        ]

    def __str__(self):
        return f"{self.original_name} ({self.context_type})"

    @property
    def s3_key(self):
        """Full S3 key including the tenant storage prefix."""
        from django.db import connection          # connection.tenant set by django-tenants
        prefix = getattr(connection.tenant, 'storage_prefix', 'unknown')
        return f"{prefix}/{self.relative_path}"
