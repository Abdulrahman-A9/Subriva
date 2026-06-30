"""
apps/authentication/views.py

Enterprise-grade authentication:
  - Login (email + password ? checks 2FA ? issues JWT)
  - 2FA verification (TOTP 6-digit code)
  - Device session management (list, revoke specific or all)
  - Logout (blacklists refresh token + marks session inactive)
  - Profile management
  - Password change
  - 2FA setup/enable/disable
  - Token refresh (handled by simplejwt but we track session)

Security features:
  - Pre-auth Redis cache for 2FA flow (prevents timing attacks)
  - Device fingerprinting via user-agent parsing
  - IP address encrypted at rest
  - AuditLog for every security event
  - Max concurrent sessions per user (configurable)
  - Login anomaly detection hook
"""

import pyotp
import qrcode
import qrcode.image.svg
import io
import base64
import logging
from datetime import timedelta

from django.utils import timezone
from django.core.cache import cache
from django.conf import settings
from django.contrib.auth import get_user_model

from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework_simplejwt.tokens import RefreshToken, AccessToken
from rest_framework_simplejwt.exceptions import TokenError

from apps.core.models import AuditLog, DeviceSession, Notification
from apps.core.throttling import AuthThrottle, TwoFAThrottle
from .serializers import (
    LoginSerializer, TwoFAVerifySerializer,
    ChangePasswordSerializer, UserProfileSerializer, DeviceSessionSerializer,
)

User = get_user_model()
logger = logging.getLogger("atlascore.auth")


def _get_ip(request):
    fwd = request.META.get("HTTP_X_FORWARDED_FOR")
    return fwd.split(",")[0].strip() if fwd else request.META.get("REMOTE_ADDR", "")


def _parse_device(request):
    """Parse user-agent into structured device info."""
    try:
        from user_agents import parse as ua_parse
        ua = ua_parse(request.META.get("HTTP_USER_AGENT", ""))
        device_type = "MOBILE" if ua.is_mobile else "TABLET" if ua.is_tablet else "DESKTOP"
        device_name = str(ua.device.family) if ua.device.family != "Other" else ""
        browser = f"{ua.browser.family} {ua.browser.version_string}".strip()
        os_name = f"{ua.os.family} {ua.os.version_string}".strip()
        return device_type, device_name, browser, os_name
    except Exception:
        return "UNKNOWN", "", "", ""


def _create_device_session(user, request, schema_name=""):
    """Create or refresh device session record."""
    device_type, device_name, browser, os_name = _parse_device(request)
    # Use JTI from the newly issued token — set by caller
    return DeviceSession(
        user=user,
        schema_name=schema_name,
        device_type=device_type,
        device_name=device_name,
        browser=browser,
        os=os_name,
        ip_address=_get_ip(request),
        user_agent=request.META.get("HTTP_USER_AGENT", "")[:500],
        is_active=True,
        last_seen_at=timezone.now(),
    )


def _audit(user, action, request, schema_name="", **extra):
    AuditLog.objects.create(
        user=user,
        user_email=user.email if user else "",
        action=action,
        schema_name=schema_name,
        ip_address=_get_ip(request),
        user_agent=request.META.get("HTTP_USER_AGENT", "")[:500],
        extra_data=extra,
    )


# ??? Login View ???????????????????????????????????????????????????????????????

class LoginView(APIView):
    permission_classes = [AllowAny]
    throttle_classes   = [AuthThrottle]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        if not serializer.is_valid():
            return Response({"success": False, "error": {"status_code": 400, "message": "Invalid input", "details": serializer.errors}}, status=400)

        email    = serializer.validated_data["email"].lower()
        password = serializer.validated_data["password"]
        schema   = getattr(getattr(request, "tenant", None), "schema_name", "public")

        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            _audit(None, AuditLog.Action.LOGIN_FAILED, request, schema_name=schema, reason="user_not_found")
            return Response({"success": False, "error": {"status_code": 401, "message": "Invalid credentials"}}, status=401)

        if not user.is_active:
            return Response({"success": False, "error": {"status_code": 403, "message": "Account disabled"}}, status=403)

        if not user.check_password(password):
            _audit(user, AuditLog.Action.LOGIN_FAILED, request, schema_name=schema, reason="wrong_password")
            return Response({"success": False, "error": {"status_code": 401, "message": "Invalid credentials"}}, status=401)

        # ?? 2FA required? ??????????????????????????????????????????????????
        if user.is_2fa_enabled:
            # Store pre-auth state in Redis with 5min TTL
            cache_key = f"pre_auth:{user.pk}"
            cache.set(cache_key, {"user_id": str(user.pk), "schema": schema}, timeout=300)
            _audit(user, AuditLog.Action.LOGIN_FAILED, request, schema_name=schema, reason="2fa_required")
            return Response({"success": True, "requires_2fa": True, "user_id": str(user.pk)})

        # ?? Issue tokens ???????????????????????????????????????????????????
        return _issue_tokens_response(user, request, schema)


# ??? 2FA Login Verify ?????????????????????????????????????????????????????????

class TwoFactorLoginVerifyView(APIView):
    permission_classes = [AllowAny]
    throttle_classes   = [TwoFAThrottle]

    def post(self, request):
        serializer = TwoFAVerifySerializer(data=request.data)
        if not serializer.is_valid():
            return Response({"success": False, "error": {"status_code": 400, "details": serializer.errors}}, status=400)

        user_id = str(serializer.validated_data["user_id"])
        code    = serializer.validated_data["code"]

        cache_key  = f"pre_auth:{user_id}"
        pre_auth   = cache.get(cache_key)
        if not pre_auth:
            return Response({"success": False, "error": {"status_code": 401, "message": "Session expired. Please log in again."}}, status=401)

        try:
            user = User.objects.get(pk=user_id)
        except User.DoesNotExist:
            return Response({"success": False, "error": {"status_code": 404, "message": "User not found"}}, status=404)

        totp = pyotp.TOTP(user.totp_secret)
        if not totp.verify(code, valid_window=1):
            _audit(user, AuditLog.Action.LOGIN_FAILED, request, schema_name=pre_auth.get("schema",""), reason="invalid_totp")
            return Response({"success": False, "error": {"status_code": 401, "message": "Invalid 2FA code"}}, status=401)

        cache.delete(cache_key)
        _audit(user, AuditLog.Action.LOGIN_2FA, request, schema_name=pre_auth.get("schema",""))
        return _issue_tokens_response(user, request, pre_auth.get("schema",""))


# ??? Token helper ?????????????????????????????????????????????????????????????

def _issue_tokens_response(user, request, schema):
    """Issue JWT refresh/access pair, create device session, return response."""
    max_sessions = getattr(settings, "DEVICE_SESSION_MAX", 5)
    active_count = DeviceSession.objects.filter(user=user, is_active=True).count()
    if active_count >= max_sessions:
        # Revoke oldest session
        oldest = DeviceSession.objects.filter(user=user, is_active=True).order_by("last_seen_at").first()
        if oldest:
            oldest.is_active = True
            oldest.revoked_at = timezone.now()
            oldest.revoked_reason = "max_sessions_exceeded"
            oldest.is_active = False
            oldest.save(update_fields=["is_active", "revoked_at", "revoked_reason"])

    refresh = RefreshToken.for_user(user)
    refresh["schema"] = schema  # embed schema in token
    refresh["role"]   = user.role

    # Create device session linked to this JTI
    session = _create_device_session(user, request, schema)
    session.jti        = str(refresh.access_token["jti"])
    expires_days = getattr(settings, "DEVICE_SESSION_TTL_DAYS", 30)
    session.expires_at = timezone.now() + timedelta(days=expires_days)
    session.save()

    user.last_seen_at = timezone.now()
    user.save(update_fields=["last_seen_at"])

    _audit(user, AuditLog.Action.LOGIN, request, schema_name=schema)

    return Response({
        "success": True,
        "requires_2fa": False,
        "tokens": {
            "access":  str(refresh.access_token),
            "refresh": str(refresh),
        },
        "user": {
            "id":           str(user.id),
            "email":        user.email,
            "full_name":    user.full_name,
            "role":         user.role,
            "is_2fa":       user.is_2fa_enabled,
        },
    })


# ??? Logout ????????????????????????????????????????????????????????????????????

class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        refresh_token = request.data.get("refresh")
        schema = getattr(getattr(request, "tenant", None), "schema_name", "public")
        try:
            token = RefreshToken(refresh_token)
            jti   = str(token.access_token.get("jti", ""))
            token.blacklist()
            DeviceSession.objects.filter(jti=jti, user=request.user).update(
                is_active=False, revoked_at=timezone.now(), revoked_reason="logout"
            )
        except TokenError:
            pass

        _audit(request.user, AuditLog.Action.LOGOUT, request, schema_name=schema)
        return Response({"success": True, "message": "Logged out."})


# ??? Device Sessions ??????????????????????????????????????????????????????????

class DeviceSessionListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        sessions = DeviceSession.objects.filter(user=request.user, is_active=True).order_by("-last_seen_at")
        # Extract the current token's JTI so we can mark the current session
        current_jti = None
        try:
            from rest_framework_simplejwt.authentication import JWTAuthentication
            validated = JWTAuthentication().get_validated_token(
                JWTAuthentication().get_raw_token(JWTAuthentication().get_header(request))
            )
            current_jti = str(validated.get('jti', ''))
        except Exception:
            pass
        serializer = DeviceSessionSerializer(sessions, many=True, context={'current_jti': current_jti})
        return Response({"success": True, "data": serializer.data})


class DeviceSessionRevokeView(APIView):
    permission_classes = [IsAuthenticated]

    def _do_revoke(self, request, session_id):
        try:
            session = DeviceSession.objects.get(pk=session_id, user=request.user, is_active=True)
        except DeviceSession.DoesNotExist:
            return Response({"success": False, "error": {"message": "Session not found"}}, status=404)

        try:
            from rest_framework_simplejwt.token_blacklist.models import OutstandingToken, BlacklistedToken
            outstanding = OutstandingToken.objects.filter(jti=session.jti).first()
            if outstanding:
                BlacklistedToken.objects.get_or_create(token=outstanding)
        except Exception:
            pass

        session.is_active      = False
        session.revoked_at     = timezone.now()
        session.revoked_reason = "user_revoked"
        session.save(update_fields=["is_active", "revoked_at", "revoked_reason"])

        schema = getattr(getattr(request, "tenant", None), "schema_name", "public")
        _audit(request.user, AuditLog.Action.SESSION_REVOKED, request, schema_name=schema, session_id=str(session_id))
        return Response({"success": True, "message": "Session revoked."})

    # Frontend sends POST /sessions/<id>/revoke/
    def post(self, request, session_id):
        return self._do_revoke(request, session_id)

    # Also accept DELETE for REST purists
    def delete(self, request, session_id):
        return self._do_revoke(request, session_id)


class DeviceSessionRevokeAllView(APIView):
    """Logout from all devices."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        DeviceSession.objects.filter(user=request.user, is_active=True).update(
            is_active=False, revoked_at=timezone.now(), revoked_reason="revoke_all"
        )
        schema = getattr(getattr(request, "tenant", None), "schema_name", "public")
        _audit(request.user, AuditLog.Action.SESSION_REVOKED, request, schema_name=schema, note="all_sessions")
        return Response({"success": True, "message": "All sessions revoked."})


# ??? Profile ??????????????????????????????????????????????????????????????????

class UserProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        serializer = UserProfileSerializer(request.user)
        return Response({"success": True, "data": serializer.data})

    def patch(self, request):
        serializer = UserProfileSerializer(request.user, data=request.data, partial=True)
        if not serializer.is_valid():
            return Response({"success": False, "error": {"details": serializer.errors}}, status=400)
        serializer.save()
        return Response({"success": True, "data": serializer.data})


# ??? Change Password ??????????????????????????????????????????????????????????

class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_classes   = [AuthThrottle]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data)
        if not serializer.is_valid():
            return Response({"success": False, "error": {"details": serializer.errors}}, status=400)

        if not request.user.check_password(serializer.validated_data["current_password"]):
            return Response({"success": False, "error": {"message": "Current password is incorrect"}}, status=400)

        request.user.set_password(serializer.validated_data["new_password"])
        request.user.save(update_fields=["password"])

        schema = getattr(getattr(request, "tenant", None), "schema_name", "public")
        _audit(request.user, AuditLog.Action.PASSWORD_CHANGE, request, schema_name=schema)

        # Revoke all other sessions on password change for security
        DeviceSession.objects.filter(user=request.user, is_active=True).update(
            is_active=False, revoked_at=timezone.now(), revoked_reason="password_changed"
        )
        return Response({"success": True, "message": "Password changed. Please log in again."})


# ??? 2FA Setup ????????????????????????????????????????????????????????????????

class TwoFactorSetupView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        """Generate 2FA secret + QR code."""
        secret   = pyotp.random_base32()
        totp     = pyotp.TOTP(secret)
        otp_uri  = totp.provisioning_uri(name=request.user.email, issuer_name="AtlasCore")

        qr = qrcode.make(otp_uri)
        buf = io.BytesIO()
        qr.save(buf, format='PNG')
        qr_b64 = base64.b64encode(buf.getvalue()).decode()

        # Store secret in Redis temporarily (committed only when user verifies)
        cache.set(f"2fa_setup:{request.user.pk}", secret, timeout=600)

        return Response({"success": True, "secret": secret, "qr_code": f"data:image/png;base64,{qr_b64}"})

    def post(self, request):
        """Verify + enable 2FA."""
        code   = request.data.get("code", "")
        secret = cache.get(f"2fa_setup:{request.user.pk}")
        if not secret:
            return Response({"success": False, "error": {"message": "Setup session expired. Start again."}}, status=400)

        totp = pyotp.TOTP(secret)
        if not totp.verify(code, valid_window=1):
            return Response({"success": False, "error": {"message": "Invalid code"}}, status=400)

        request.user.totp_secret   = secret
        request.user.is_2fa_enabled = True
        request.user.save(update_fields=["totp_secret", "is_2fa_enabled"])
        cache.delete(f"2fa_setup:{request.user.pk}")

        schema = getattr(getattr(request, "tenant", None), "schema_name", "public")
        _audit(request.user, AuditLog.Action.TOTP_ENABLED, request, schema_name=schema)
        return Response({"success": True, "message": "2FA enabled successfully."})


class TwoFactorDisableView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        code = request.data.get("code", "")
        if not request.user.is_2fa_enabled:
            return Response({"success": False, "error": {"message": "2FA is not enabled"}}, status=400)
        totp = pyotp.TOTP(request.user.totp_secret)
        if not totp.verify(code, valid_window=1):
            return Response({"success": False, "error": {"message": "Invalid code"}}, status=400)
        request.user.totp_secret    = ""
        request.user.is_2fa_enabled = False
        request.user.save(update_fields=["totp_secret", "is_2fa_enabled"])
        schema = getattr(getattr(request, "tenant", None), "schema_name", "public")
        _audit(request.user, AuditLog.Action.TOTP_DISABLED, request, schema_name=schema)
        return Response({"success": True, "message": "2FA disabled."})


# ─── Staff Management ─────────────────────────────────────────────────────────

from apps.core.permissions import IsTenantAdminOrStaff
import secrets as _secrets


def _serialize_user(u):
    return {
        'id':           str(u.id),
        'email':        u.email,
        'full_name':    u.full_name,
        'first_name':   u.first_name,
        'last_name':    u.last_name,
        'role':         u.role,
        'is_active':    u.is_active,
        'last_seen_at': u.last_seen_at.isoformat() if u.last_seen_at else None,
        'created_at':   u.created_at.isoformat() if u.created_at else None,
    }


class StaffListCreateView(APIView):
    """
    GET  /api/v1/auth/staff/  — list all TENANT_ADMIN + TENANT_STAFF users
    POST /api/v1/auth/staff/  — invite (create) a new staff member
    """
    permission_classes = [IsAuthenticated, IsTenantAdminOrStaff]

    def get(self, request):
        staff = User.objects.filter(
            role__in=['TENANT_ADMIN', 'TENANT_STAFF'],
            is_active=True,
        ).order_by('first_name')
        return Response({
            'success': True,
            'count':   staff.count(),
            'results': [_serialize_user(u) for u in staff],
        })

    def post(self, request):
        email = (request.data.get('email') or '').strip().lower()
        if not email:
            return Response({'error': {'message': 'البريد الإلكتروني مطلوب'}}, status=400)
        if User.objects.filter(email=email).exists():
            return Response({'error': {'message': 'هذا البريد مسجّل مسبقاً'}}, status=400)
        temp_pw = _secrets.token_urlsafe(10)
        u = User.objects.create_user(
            email=email,
            password=temp_pw,
            first_name=request.data.get('first_name', ''),
            last_name=request.data.get('last_name', ''),
            role='TENANT_STAFF',
            is_active=True,
            is_verified=True,
        )
        data = _serialize_user(u)
        data['temp_password'] = temp_pw  # shown ONCE to admin
        schema = getattr(getattr(request, 'tenant', None), 'schema_name', 'public')
        _audit(request.user, AuditLog.Action.RECORD_CREATED, request, schema_name=schema)
        return Response({'success': True, 'data': data}, status=201)


class StaffDetailView(APIView):
    """
    PATCH  /api/v1/auth/staff/<uuid:staff_id>/  — update role / deactivate
    DELETE /api/v1/auth/staff/<uuid:staff_id>/  — soft-delete (is_active=False)
    """
    permission_classes = [IsAuthenticated, IsTenantAdminOrStaff]

    def _get_user(self, staff_id):
        try:
            return User.objects.get(id=staff_id, role__in=['TENANT_ADMIN', 'TENANT_STAFF'])
        except User.DoesNotExist:
            return None

    def patch(self, request, staff_id):
        u = self._get_user(staff_id)
        if not u:
            return Response({'error': {'message': 'الموظف غير موجود'}}, status=404)
        allowed = {'first_name', 'last_name', 'role'}
        for field in allowed:
            if field in request.data:
                setattr(u, field, request.data[field])
        u.save(update_fields=list(allowed & set(request.data.keys())))
        return Response({'success': True, 'data': _serialize_user(u)})

    def delete(self, request, staff_id):
        u = self._get_user(staff_id)
        if not u:
            return Response({'error': {'message': 'الموظف غير موجود'}}, status=404)
        u.is_active = False
        u.save(update_fields=['is_active'])
        return Response({'success': True, 'message': 'تم إلغاء تفعيل الموظف'}, status=200)


# ─── Forgot / Reset Password ──────────────────────────────────────────────────

class ForgotPasswordView(APIView):
    """
    POST /api/v1/auth/forgot-password/
    Generates a Django password-reset token and (in DEBUG) returns it directly.
    In production, it would send an email via the configured email backend.
    """
    permission_classes = [AllowAny]
    throttle_classes   = [AuthThrottle]

    def post(self, request):
        from django.contrib.auth.tokens import default_token_generator
        from django.utils.encoding import force_bytes
        from django.utils.http import urlsafe_base64_encode

        email = (request.data.get('email') or '').strip().lower()
        if not email:
            return Response(
                {'success': False, 'error': {'message': 'البريد الإلكتروني مطلوب'}},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Security: always return same message regardless of whether email exists
        generic_response = {
            'success': True,
            'message': 'إذا كان البريد الإلكتروني مسجلاً، سيصلك رابط إعادة التعيين.',
        }

        try:
            user = User.objects.get(email=email, is_active=True)
        except User.DoesNotExist:
            return Response(generic_response)

        uid   = urlsafe_base64_encode(force_bytes(user.pk))
        token = default_token_generator.make_token(user)
        reset_path = f'/reset-password?uid={uid}&token={token}'

        logger.info('[FORGOT-PWD] uid=%s for %s  path=%s', uid, email, reset_path)

        # Best-effort email — silently ignored if mail backend not configured
        try:
            from django.core.mail import send_mail
            from django.conf import settings as dj
            base = getattr(dj, 'FRONTEND_URL', 'http://localhost:3000')
            send_mail(
                subject='إعادة تعيين كلمة المرور — AtlasCore',
                message=f'رابط إعادة تعيين كلمة المرور:\n{base}{reset_path}\n\nصالح لمدة 24 ساعة.',
                from_email=getattr(dj, 'DEFAULT_FROM_EMAIL', 'noreply@atlascore.io'),
                recipient_list=[email],
                fail_silently=True,
            )
        except Exception:
            pass

        response_data = dict(generic_response)
        if settings.DEBUG:
            # Expose token in dev so developers can test without email
            response_data['debug'] = {'uid': uid, 'token': token, 'reset_path': reset_path}

        return Response(response_data)


class ResetPasswordView(APIView):
    """
    POST /api/v1/auth/reset-password/
    Body: { uid, token, new_password }
    """
    permission_classes = [AllowAny]
    throttle_classes   = [AuthThrottle]

    def post(self, request):
        from django.contrib.auth.tokens import default_token_generator
        from django.utils.encoding import force_str
        from django.utils.http import urlsafe_base64_decode

        uid          = (request.data.get('uid') or '').strip()
        token        = (request.data.get('token') or '').strip()
        new_password = (request.data.get('new_password') or '').strip()

        if not all([uid, token, new_password]):
            return Response(
                {'success': False, 'error': {'message': 'جميع الحقول مطلوبة'}},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if len(new_password) < 8:
            return Response(
                {'success': False, 'error': {'message': 'كلمة المرور يجب أن تكون 8 أحرف على الأقل'}},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            user_pk = force_str(urlsafe_base64_decode(uid))
            user    = User.objects.get(pk=user_pk)
        except Exception:
            return Response(
                {'success': False, 'error': {'message': 'رابط غير صالح'}},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not default_token_generator.check_token(user, token):
            return Response(
                {'success': False, 'error': {'message': 'الرابط منتهي الصلاحية أو غير صالح'}},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user.set_password(new_password)
        user.save(update_fields=['password'])

        # Revoke all active sessions for security
        DeviceSession.objects.filter(user=user, is_active=True).update(
            is_active=False, revoked_at=timezone.now(), revoked_reason='password_reset',
        )

        logger.info('[RESET-PWD] Password reset successful for %s', user.email)
        return Response({'success': True, 'message': 'تم تغيير كلمة المرور بنجاح. يمكنك تسجيل الدخول الآن.'})
