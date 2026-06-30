"""
apps/core/emails.py

Central email sending utility using Django's anymail (Mailgun in production,
console backend in dev).  All templates are inline to avoid filesystem deps.

Usage:
    from apps.core.emails import send_welcome_email
    send_welcome_email(user, tenant_name='SuperGym')
"""

import logging
from django.core.mail import EmailMultiAlternatives
from django.conf import settings
from django.template.loader import render_to_string
from django.utils import timezone

logger = logging.getLogger('core.emails')


def _send(subject: str, to: str, html: str, text: str = ''):
    """Low-level send wrapper — catches and logs all exceptions."""
    from_email = getattr(settings, 'DEFAULT_FROM_EMAIL', 'noreply@subriva.com')
    try:
        msg = EmailMultiAlternatives(subject, text or subject, from_email, [to])
        msg.attach_alternative(html, 'text/html')
        msg.send(fail_silently=False)
        logger.info('Email sent to %s — %s', to, subject)
    except Exception as exc:
        logger.error('Failed to send email to %s (%s): %s', to, subject, exc)


# ─── Templates (inline HTML) ──────────────────────────────────────────────────

def _base_template(title: str, body: str, cta_url: str = '', cta_text: str = '') -> str:
    cta_block = ''
    if cta_url:
        cta_block = f'''
        <tr>
          <td align="center" style="padding:24px 0;">
            <a href="{cta_url}" style="background:#0066ff;color:#fff;padding:12px 28px;
               border-radius:6px;text-decoration:none;font-weight:600;font-size:15px;">
              {cta_text}
            </a>
          </td>
        </tr>'''
    return f'''
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>{title}</title></head>
<body style="margin:0;padding:0;background:#f5f5f5;font-family:Arial,sans-serif;direction:rtl;">
  <table width="100%" cellpadding="0" cellspacing="0">
    <tr><td align="center" style="padding:40px 16px;">
      <table width="600" cellpadding="0" cellspacing="0"
             style="background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.08);">
        <tr>
          <td style="background:#0066ff;padding:28px 40px;">
            <p style="margin:0;color:#fff;font-size:22px;font-weight:700;">Subriva</p>
          </td>
        </tr>
        <tr>
          <td style="padding:36px 40px;color:#333;font-size:15px;line-height:1.7;">
            {body}
          </td>
        </tr>
        {cta_block}
        <tr>
          <td style="background:#f9f9f9;padding:20px 40px;text-align:center;
                     color:#888;font-size:12px;">
            © {timezone.now().year} Subriva — هذا البريد تلقائي، لا ترد عليه.
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>'''


# ─── Public API ───────────────────────────────────────────────────────────────

def send_welcome_email(user, tenant_name: str = '', login_url: str = ''):
    """Sent when a new tenant is registered or a new user is created."""
    name  = user.first_name or user.email
    title = 'مرحباً بك في Subriva'
    body  = f'''
        <p>مرحباً <strong>{name}</strong>،</p>
        <p>تم إنشاء حسابك بنجاح{" في " + tenant_name if tenant_name else ""}.</p>
        <p>يمكنك الآن تسجيل الدخول وإدارة منشأتك بالكامل من لوحة التحكم.</p>
    '''
    html = _base_template(title, body, cta_url=login_url or settings.FRONTEND_URL,
                          cta_text='تسجيل الدخول')
    _send(title, user.email, html)


def send_password_reset_email(user, reset_url: str):
    title = 'إعادة تعيين كلمة المرور'
    body  = f'''
        <p>مرحباً <strong>{user.first_name or user.email}</strong>،</p>
        <p>تلقينا طلباً لإعادة تعيين كلمة المرور. اضغط على الزر التالي:</p>
        <p style="color:#888;font-size:13px;">صلاحية هذا الرابط تنتهي خلال 15 دقيقة.</p>
    '''
    html = _base_template(title, body, cta_url=reset_url, cta_text='إعادة تعيين كلمة المرور')
    _send(title, user.email, html)


def send_membership_expiry_warning(user_email: str, member_name: str,
                                   plan_name: str, expiry_date, days_left: int):
    title = f'تنبيه: اشتراكك ينتهي خلال {days_left} يوم'
    body  = f'''
        <p>مرحباً <strong>{member_name}</strong>،</p>
        <p>اشتراكك في باقة <strong>{plan_name}</strong>
           سينتهي بتاريخ <strong>{expiry_date}</strong>.</p>
        <p>قم بالتجديد الآن لتجنب انقطاع خدمتك.</p>
    '''
    html = _base_template(title, body)
    _send(title, user_email, html)


def send_invoice_email(user_email: str, member_name: str,
                       invoice_number: str, total: str, due_date):
    title = f'فاتورة جديدة — {invoice_number}'
    body  = f'''
        <p>مرحباً <strong>{member_name}</strong>،</p>
        <p>تم إنشاء فاتورة جديدة بالتفاصيل التالية:</p>
        <table style="width:100%;border-collapse:collapse;margin:16px 0;">
          <tr style="background:#f5f5f5;">
            <td style="padding:10px;border:1px solid #eee;">رقم الفاتورة</td>
            <td style="padding:10px;border:1px solid #eee;"><strong>{invoice_number}</strong></td>
          </tr>
          <tr>
            <td style="padding:10px;border:1px solid #eee;">المبلغ الإجمالي</td>
            <td style="padding:10px;border:1px solid #eee;"><strong>SAR {total}</strong></td>
          </tr>
          <tr style="background:#f5f5f5;">
            <td style="padding:10px;border:1px solid #eee;">تاريخ الاستحقاق</td>
            <td style="padding:10px;border:1px solid #eee;">{due_date}</td>
          </tr>
        </table>
    '''
    html = _base_template(title, body)
    _send(title, user_email, html)


def send_tenant_trial_ending_email(owner_email: str, tenant_name: str,
                                   days_left: int, upgrade_url: str = ''):
    title = f'تنبيه: تجربتك المجانية تنتهي خلال {days_left} أيام'
    body  = f'''
        <p>مرحباً،</p>
        <p>تجربتك المجانية لنظام <strong>{tenant_name}</strong>
           ستنتهي خلال <strong>{days_left} أيام</strong>.</p>
        <p>قم بترقية خطتك الآن للاستمرار في استخدام جميع الميزات دون انقطاع.</p>
    '''
    html = _base_template(title, body,
                          cta_url=upgrade_url or settings.FRONTEND_URL,
                          cta_text='ترقية الخطة الآن')
    _send(title, owner_email, html)


def send_tenant_suspended_email(owner_email: str, tenant_name: str, reason: str):
    title = 'تم إيقاف حسابك مؤقتاً'
    body  = f'''
        <p>مرحباً،</p>
        <p>تم إيقاف حساب <strong>{tenant_name}</strong> مؤقتاً
           بسبب: <strong>{reason}</strong>.</p>
        <p>للإعادة التفعيل يرجى التواصل مع فريق الدعم أو تسوية الدفعات المستحقة.</p>
    '''
    html = _base_template(title, body)
    _send(title, owner_email, html)


def send_2fa_code_email(user_email: str, code: str):
    """Fallback 2FA via email (when TOTP not enrolled)."""
    title = 'رمز التحقق الثنائي'
    body  = f'''
        <p>رمز التحقق الخاص بك هو:</p>
        <p style="font-size:36px;font-weight:700;letter-spacing:8px;
                  text-align:center;color:#0066ff;">{code}</p>
        <p style="color:#888;font-size:13px;">صالح لمدة 5 دقائق فقط. لا تشاركه مع أحد.</p>
    '''
    html = _base_template(title, body)
    _send(title, user_email, html)
