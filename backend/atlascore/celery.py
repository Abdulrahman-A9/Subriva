"""
AtlasCore Celery Configuration — django-tenants aware

PATTERN for tenant-scoped tasks:
    from atlascore.celery import tenant_task

    @tenant_task
    def send_expiry_notifications(schema_name):
        # 'with schema_context(schema_name)' is handled automatically
        from apps.members.models import Member
        members = Member.objects.filter(...)  # queries tenant schema
        ...

OR manually:
    @app.task
    def my_task(schema_name, *args):
        from django_tenants.utils import schema_context
        with schema_context(schema_name):
            # all ORM calls run inside this tenant's PostgreSQL schema
            ...
"""
import os
import logging
import functools
from celery import Celery

logger = logging.getLogger('celery.tasks')

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'atlascore.settings.development')

app = Celery('atlascore')
app.config_from_object('django.conf:settings', namespace='CELERY')
app.autodiscover_tasks()


# ---------------------------------------------------------------------------
# Tenant-aware task decorator
# ---------------------------------------------------------------------------

def tenant_task(func):
    """
    Wraps a Celery task so that the first argument is always `schema_name`
    and the task body executes within that tenant's schema context.

    Usage:
        @tenant_task
        def process_renewals(schema_name):
            ...   # DB calls here hit the correct tenant schema

        # Dispatch:
        process_renewals.delay(schema_name='gymco_sa')
    """
    @app.task(name=f"{func.__module__}.{func.__name__}", bind=True)
    @functools.wraps(func)
    def wrapper(self, schema_name, *args, **kwargs):
        from django_tenants.utils import schema_context
        with schema_context(schema_name):
            return func(schema_name, *args, **kwargs)
    return wrapper


# ---------------------------------------------------------------------------
# Built-in platform tasks
# ---------------------------------------------------------------------------

@app.task(bind=True, ignore_result=True)
def debug_task(self):
    print(f'Request: {self.request!r}')


@app.task(name='atlascore.tasks.expire_memberships')
def expire_memberships(schema_name: str):
    """Mark expired memberships — runs daily per tenant schema."""
    from django_tenants.utils import schema_context
    from django.utils import timezone

    with schema_context(schema_name):
        from apps.members.models import Membership
        expired_count = Membership.objects.filter(
            status='ACTIVE',
            end_date__lt=timezone.now().date(),
        ).update(status='EXPIRED')
        return {'schema': schema_name, 'expired': expired_count}


@app.task(name='atlascore.tasks.check_overdue_invoices')
def check_overdue_invoices(schema_name: str):
    """Mark invoices as OVERDUE when past due date — runs daily per tenant schema."""
    from django_tenants.utils import schema_context
    from django.utils import timezone

    with schema_context(schema_name):
        from apps.billing.models import Invoice
        overdue_count = Invoice.objects.filter(
            status__in=['PENDING', 'SENT', 'PARTIAL'],
            due_date__lt=timezone.now().date(),
        ).update(status='OVERDUE')
        return {'schema': schema_name, 'overdue': overdue_count}


@app.task(name='atlascore.tasks.run_daily_jobs_all_tenants')
def run_daily_jobs_all_tenants():
    """
    Coordinator task — dispatches per-tenant daily jobs.
    Runs in the public schema (no schema_context needed).
    Scheduled via Celery Beat.
    """
    from apps.platform.models import Tenant
    for tenant in Tenant.objects.filter(is_active=True).values_list('schema_name', flat=True):
        expire_memberships.delay(tenant)
        check_overdue_invoices.delay(tenant)


@app.task(name='atlascore.tasks.send_trial_expiry_warnings')
def send_trial_expiry_warnings():
    """
    Notify tenant owners whose trial ends in 7 days or 1 day.
    Runs in PUBLIC schema — reads TenantSubscription directly.
    """
    from django.utils import timezone
    from datetime import timedelta
    from apps.platform.models import TenantSubscription
    from apps.core.emails import send_tenant_trial_ending_email

    now      = timezone.now()
    for days in (7, 1):
        threshold_start = now + timedelta(days=days) - timedelta(hours=1)
        threshold_end   = now + timedelta(days=days) + timedelta(hours=1)
        subs = TenantSubscription.objects.filter(
            status='TRIALING',
            trial_end__range=(threshold_start, threshold_end),
        ).select_related('tenant')
        for sub in subs:
            try:
                send_tenant_trial_ending_email(
                    owner_email  = sub.tenant.owner_email,
                    tenant_name  = sub.tenant.name,
                    days_left    = days,
                    upgrade_url  = '',
                )
            except Exception as exc:
                logger.error('Trial warning email failed for %s: %s', sub.tenant.schema_name, exc)


@app.task(name='atlascore.tasks.auto_suspend_unpaid_tenants')
def auto_suspend_unpaid_tenants():
    """
    Suspend tenants whose subscription has been PAST_DUE or UNPAID
    for more than GRACE_PERIOD_DAYS (default 7) without payment.
    """
    from django.utils import timezone
    from datetime import timedelta
    from apps.platform.models import Tenant, TenantSubscription
    from apps.core.emails import send_tenant_suspended_email
    from apps.core.models import AuditLog

    GRACE_PERIOD_DAYS = 7
    cutoff = timezone.now() - timedelta(days=GRACE_PERIOD_DAYS)

    overdue_subs = TenantSubscription.objects.filter(
        status__in=['PAST_DUE', 'UNPAID'],
        updated_at__lte=cutoff,
    ).select_related('tenant')

    for sub in overdue_subs:
        tenant = sub.tenant
        if tenant.status == Tenant.Status.ACTIVE:
            tenant.status = Tenant.Status.SUSPENDED
            tenant.save(update_fields=['status', 'updated_at'])
            AuditLog.objects.create(
                schema_name = tenant.schema_name,
                action      = AuditLog.Action.TENANT_SUSPENDED,
                resource    = 'Tenant',
                resource_id = str(tenant.pk),
                extra_data  = {'reason': 'auto_suspend_unpaid', 'sub_status': sub.status},
            )
            try:
                send_tenant_suspended_email(
                    owner_email = tenant.owner_email,
                    tenant_name = tenant.name,
                    reason      = 'عدم تسوية الدفعات المستحقة',
                )
            except Exception as exc:
                logger.error('Suspension email failed for %s: %s', tenant.schema_name, exc)
            logger.warning('Auto-suspended tenant: %s (sub_status=%s)', tenant.schema_name, sub.status)
