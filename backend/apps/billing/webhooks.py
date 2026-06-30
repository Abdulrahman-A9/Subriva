"""
apps/billing/webhooks.py

Stripe and Moyasar webhook handlers.
These endpoints live in PUBLIC schema URL conf (urls_public.py) because
they receive calls from payment gateways — NO tenant domain/schema context.

We look up TenantSubscription by the external subscription ID (encrypted field),
then change subscription status accordingly.

Security:
  - Stripe:  signature verified via stripe.Webhook.construct_event()
  - Moyasar: HMAC-SHA256 signature in X-Moyasar-Signature header
"""

import hmac
import hashlib
import json
import logging

import stripe
from django.conf import settings
from django.http import HttpResponse
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST

from apps.platform.models import Tenant, TenantSubscription
from apps.core.models import AuditLog

logger = logging.getLogger('billing.webhooks')


# ─── helpers ──────────────────────────────────────────────────────────────────

def _log(tenant, action, extra=None):
    AuditLog.objects.create(
        schema_name = tenant.schema_name if tenant else 'public',
        action      = action,
        resource    = 'TenantSubscription',
        extra_data  = extra or {},
    )


def _suspend_tenant(tenant: Tenant, reason: str):
    tenant.status = Tenant.Status.SUSPENDED
    tenant.save(update_fields=['status', 'updated_at'])
    logger.warning('Tenant suspended: %s — %s', tenant.schema_name, reason)
    _log(tenant, AuditLog.Action.TENANT_SUSPENDED, {'reason': reason})


def _set_subscription_status(sub: TenantSubscription, new_status: str,
                              period_end=None, cancelled_at=None):
    sub.status = new_status
    if period_end:
        sub.current_period_end = period_end
    if cancelled_at:
        sub.cancelled_at = cancelled_at
    sub.updated_at = timezone.now()
    update_fields = ['status', 'updated_at']
    if period_end:
        update_fields.append('current_period_end')
    if cancelled_at:
        update_fields.append('cancelled_at')
    sub.save(update_fields=update_fields)
    _log(sub.tenant, AuditLog.Action.SUBSCRIPTION_CHANGED,
         {'new_status': new_status})


# ─── Stripe ───────────────────────────────────────────────────────────────────

@csrf_exempt
@require_POST
def stripe_webhook(request):
    stripe.api_key = settings.STRIPE_SECRET_KEY
    payload    = request.body
    sig_header = request.META.get('HTTP_STRIPE_SIGNATURE', '')

    try:
        event = stripe.Webhook.construct_event(
            payload, sig_header, settings.STRIPE_WEBHOOK_SECRET
        )
    except stripe.error.SignatureVerificationError:
        logger.warning('Stripe webhook signature verification failed')
        return HttpResponse(status=400)
    except Exception as exc:
        logger.error('Stripe webhook parse error: %s', exc)
        return HttpResponse(status=400)

    data       = event['data']['object']
    event_type = event['type']

    # Find subscription by stripe subscription ID
    stripe_sub_id = data.get('id') or data.get('subscription', '')
    sub = TenantSubscription.objects.filter(
        stripe_subscription_id=stripe_sub_id
    ).select_related('tenant').first()

    if not sub:
        # Not our subscription (could be a test or unknown)
        return HttpResponse(status=200)

    try:
        if event_type == 'invoice.payment_succeeded':
            period_end = timezone.datetime.fromtimestamp(
                data.get('lines', {}).get('data', [{}])[0].get('period', {}).get('end', 0),
                tz=timezone.utc,
            ) if data.get('lines') else None
            _set_subscription_status(sub, TenantSubscription.Status.ACTIVE, period_end=period_end)
            # Re-activate tenant if it was suspended for non-payment
            if sub.tenant.status == Tenant.Status.SUSPENDED:
                sub.tenant.status = Tenant.Status.ACTIVE
                sub.tenant.save(update_fields=['status', 'updated_at'])

        elif event_type == 'invoice.payment_failed':
            _set_subscription_status(sub, TenantSubscription.Status.PAST_DUE)

        elif event_type in ('customer.subscription.deleted',):
            _set_subscription_status(
                sub, TenantSubscription.Status.CANCELLED,
                cancelled_at=timezone.now()
            )
            _suspend_tenant(sub.tenant, 'subscription_cancelled')

        elif event_type == 'customer.subscription.updated':
            stripe_status = data.get('status', '')
            STATUS_MAP = {
                'active':   TenantSubscription.Status.ACTIVE,
                'past_due': TenantSubscription.Status.PAST_DUE,
                'unpaid':   TenantSubscription.Status.UNPAID,
                'canceled': TenantSubscription.Status.CANCELLED,
                'trialing': TenantSubscription.Status.TRIALING,
            }
            new_status = STATUS_MAP.get(stripe_status)
            if new_status:
                _set_subscription_status(sub, new_status)
                if new_status == TenantSubscription.Status.UNPAID:
                    _suspend_tenant(sub.tenant, 'stripe_unpaid')

    except Exception as exc:
        logger.error('Stripe webhook handler error (%s): %s', event_type, exc, exc_info=True)
        return HttpResponse(status=500)

    return HttpResponse(status=200)


# ─── Moyasar ──────────────────────────────────────────────────────────────────

@csrf_exempt
@require_POST
def moyasar_webhook(request):
    """
    Moyasar sends a JSON payload with HMAC-SHA256 signature in
    X-Moyasar-Signature header (Base64 encoded, key = MOYASAR_WEBHOOK_SECRET).
    """
    secret = getattr(settings, 'MOYASAR_WEBHOOK_SECRET', '')
    if not secret:
        logger.warning('MOYASAR_WEBHOOK_SECRET not configured')
        return HttpResponse(status=400)

    payload       = request.body
    received_sig  = request.META.get('HTTP_X_MOYASAR_SIGNATURE', '')
    expected_sig  = hmac.new(
        secret.encode(), payload, hashlib.sha256
    ).hexdigest()

    if not hmac.compare_digest(expected_sig, received_sig):
        logger.warning('Moyasar webhook signature mismatch')
        return HttpResponse(status=400)

    try:
        data = json.loads(payload)
    except json.JSONDecodeError:
        return HttpResponse(status=400)

    event_type   = data.get('type', '')
    payment      = data.get('data', {})
    moyasar_id   = payment.get('source', {}).get('subscription_id', '') or payment.get('subscription_id', '')

    sub = TenantSubscription.objects.filter(
        moyasar_subscription_id=moyasar_id
    ).select_related('tenant').first()

    if not sub:
        return HttpResponse(status=200)

    try:
        if event_type == 'payment_paid':
            _set_subscription_status(sub, TenantSubscription.Status.ACTIVE)
            if sub.tenant.status == Tenant.Status.SUSPENDED:
                sub.tenant.status = Tenant.Status.ACTIVE
                sub.tenant.save(update_fields=['status', 'updated_at'])

        elif event_type == 'payment_failed':
            _set_subscription_status(sub, TenantSubscription.Status.PAST_DUE)

        elif event_type == 'subscription_cancelled':
            _set_subscription_status(
                sub, TenantSubscription.Status.CANCELLED,
                cancelled_at=timezone.now()
            )
            _suspend_tenant(sub.tenant, 'moyasar_subscription_cancelled')

    except Exception as exc:
        logger.error('Moyasar webhook handler error (%s): %s', event_type, exc, exc_info=True)
        return HttpResponse(status=500)

    return HttpResponse(status=200)
