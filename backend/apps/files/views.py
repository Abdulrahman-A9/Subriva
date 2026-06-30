"""
apps/files/views.py

Pre-signed URL generation for per-tenant S3 storage.
All S3 keys are namespaced by tenant.storage_prefix — tenants
can NEVER access each other's objects.
"""

import boto3
import uuid
from botocore.exceptions import ClientError
from django.conf import settings
from django.utils import timezone
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework import status

from apps.core.permissions import IsTenantAdminOrStaff
from .models import TenantFile


def _s3_client():
    return boto3.client(
        's3',
        region_name            = settings.AWS_S3_REGION_NAME,
        aws_access_key_id      = settings.AWS_ACCESS_KEY_ID,
        aws_secret_access_key  = settings.AWS_SECRET_ACCESS_KEY,
        endpoint_url           = getattr(settings, 'AWS_S3_ENDPOINT_URL', None),
    )


def _tenant_prefix():
    """Return the current tenant's storage prefix."""
    from django.db import connection
    return getattr(connection.tenant, 'storage_prefix', 'shared')


ALLOWED_MIME_TYPES = {
    'image/jpeg', 'image/png', 'image/webp', 'image/gif',
    'application/pdf',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/csv',
    'video/mp4',
    'audio/mpeg',
}

MAX_SIZE_BYTES = 50 * 1024 * 1024  # 50 MB


class PresignedUploadView(APIView):
    """
    POST /api/v1/files/presign-upload/
    Returns a pre-signed S3 PUT URL.  Client uploads directly to S3.
    Body: { filename, content_type, size_bytes, context_type?, context_id? }
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        filename     = request.data.get('filename', '').strip()
        content_type = request.data.get('content_type', '').strip()
        size_bytes   = int(request.data.get('size_bytes', 0))
        context_type = request.data.get('context_type', 'GENERAL').upper()
        context_id   = request.data.get('context_id')

        # Validation
        if not filename:
            return Response({'success': False, 'error': 'filename required'}, status=400)
        if content_type not in ALLOWED_MIME_TYPES:
            return Response({'success': False, 'error': 'mime_type not allowed'}, status=400)
        if size_bytes > MAX_SIZE_BYTES:
            return Response({'success': False, 'error': 'file exceeds 50 MB limit'}, status=400)

        # Build S3 key
        file_id       = uuid.uuid4()
        ext           = filename.rsplit('.', 1)[-1].lower() if '.' in filename else 'bin'
        relative_path = f"{context_type.lower()}/{file_id}.{ext}"
        s3_key        = f"{_tenant_prefix()}/{relative_path}"

        try:
            s3     = _s3_client()
            url    = s3.generate_presigned_url(
                'put_object',
                Params={
                    'Bucket':      settings.AWS_STORAGE_BUCKET_NAME,
                    'Key':         s3_key,
                    'ContentType': content_type,
                },
                ExpiresIn=300,   # 5 minutes
            )
        except ClientError as exc:
            return Response({'success': False, 'error': str(exc)}, status=500)

        # Save metadata (unconfirmed until client sends confirm call)
        tf = TenantFile.objects.create(
            id            = file_id,
            relative_path = relative_path,
            original_name = filename,
            context_type  = context_type,
            context_id    = context_id or None,
            size_bytes    = size_bytes,
            mime_type     = content_type,
            uploaded_by   = request.user,
        )

        return Response({
            'success': True,
            'data': {
                'file_id':    str(tf.id),
                'upload_url': url,
                'expires_in': 300,
            }
        })


class PresignedDownloadView(APIView):
    """
    GET /api/v1/files/<file_id>/download/
    Returns a short-lived pre-signed GET URL.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request, file_id):
        try:
            tf = TenantFile.objects.get(id=file_id, is_deleted=False)
        except TenantFile.DoesNotExist:
            return Response({'success': False, 'error': 'not found'}, status=404)

        try:
            s3  = _s3_client()
            url = s3.generate_presigned_url(
                'get_object',
                Params={
                    'Bucket': settings.AWS_STORAGE_BUCKET_NAME,
                    'Key':    tf.s3_key,
                },
                ExpiresIn=120,
            )
        except ClientError as exc:
            return Response({'success': False, 'error': str(exc)}, status=500)

        return Response({
            'success': True,
            'data': {
                'download_url': url,
                'expires_in':   120,
                'filename':     tf.original_name,
            }
        })


class FileListView(APIView):
    """GET /api/v1/files/?context_type=MEMBER&context_id=<uuid>"""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = TenantFile.objects.filter(is_deleted=False)
        context_type = request.query_params.get('context_type')
        context_id   = request.query_params.get('context_id')
        if context_type:
            qs = qs.filter(context_type=context_type.upper())
        if context_id:
            qs = qs.filter(context_id=context_id)

        data = [
            {
                'id':            str(f.id),
                'original_name': f.original_name,
                'file_type':     f.file_type,
                'context_type':  f.context_type,
                'context_id':    str(f.context_id) if f.context_id else None,
                'size_bytes':    f.size_bytes,
                'mime_type':     f.mime_type,
                'created_at':    f.created_at.isoformat(),
            }
            for f in qs[:100]   # max 100 per request
        ]
        return Response({'success': True, 'data': data})


class FileDeleteView(APIView):
    """DELETE /api/v1/files/<file_id>/"""
    permission_classes = [IsAuthenticated, IsTenantAdminOrStaff]

    def delete(self, request, file_id):
        try:
            tf = TenantFile.objects.get(id=file_id, is_deleted=False)
        except TenantFile.DoesNotExist:
            return Response({'success': False, 'error': 'not found'}, status=404)

        # Soft delete in DB
        tf.is_deleted = True
        tf.deleted_at = timezone.now()
        tf.save(update_fields=['is_deleted', 'deleted_at'])

        # Optionally delete from S3 (async via Celery is better for prod)
        try:
            s3 = _s3_client()
            s3.delete_object(
                Bucket=settings.AWS_STORAGE_BUCKET_NAME,
                Key=tf.s3_key,
            )
        except ClientError:
            pass   # non-fatal — storage cleanup can be retried

        return Response({'success': True})
