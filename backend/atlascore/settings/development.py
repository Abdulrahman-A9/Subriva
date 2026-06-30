"""
Development Settings — local SQLite, no Redis, no docker needed
Run: python manage.py runserver --settings=atlascore.settings.development
"""
from .base import *

DEBUG = True
ALLOWED_HOSTS = ['*']

# ─── SQLite — zero config, no PostgreSQL required ────────────────────────────
# Override the django-tenants PostgreSQL backend with plain SQLite
DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": BASE_DIR / "db_dev.sqlite3",
    }
}

# Remove the tenant DB router — SQLite has no schema support
DATABASE_ROUTERS = []

# ─── Channels — WebSocket / ASGI ─────────────────────────────────────────────
ASGI_APPLICATION = 'atlascore.asgi.application'
CHANNEL_LAYERS = {
    'default': {
        # InMemoryChannelLayer — no Redis required in dev
        'BACKEND': 'channels.layers.InMemoryChannelLayer',
    }
}

# ─── Strip apps that require PostgreSQL / Redis / optional services ───────────
_REMOVE_APPS = {
    "django_tenants",          # PostgreSQL schemas only
    "apps.platform",           # requires django_tenants (PostgreSQL)
    "debug_toolbar",           # optional, not always installed
    "django_prometheus",       # metrics — not needed locally
    "axes",                    # brute-force — disabled in dev
    "django_celery_results",   # requires celery broker
    "django_celery_beat",      # requires celery broker
    # drf_spectacular kept in dev for Swagger UI at /api/docs/
}
INSTALLED_APPS = [app for app in INSTALLED_APPS if app not in _REMOVE_APPS]

# Add channels support + chat app
if 'daphne' not in INSTALLED_APPS:
    INSTALLED_APPS = ['daphne', 'channels'] + INSTALLED_APPS + ['apps.chat']

# ─── Remove tenant middleware (requires PostgreSQL schemas) ───────────────────
_REMOVE_MW = {"TenantMain", "Prometheus", "AxesMiddleware", "TenantRateLimit", "SecurityAudit"}
MIDDLEWARE = [m for m in MIDDLEWARE if not any(x in m for x in _REMOVE_MW)]

# Dev URL conf — all APIs (public + tenant) reachable at localhost:8000
ROOT_URLCONF = "atlascore.urls_dev"

# ─── Local memory cache — no Redis required ──────────────────────────────────
CACHES = {
    "default": {
        "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
        "LOCATION": "dev-cache",
    }
}

# Store sessions in DB (not Redis) for local dev
SESSION_ENGINE = "django.contrib.sessions.backends.db"

# ─── Celery runs eagerly in dev (no broker needed) ───────────────────────────
CELERY_TASK_ALWAYS_EAGER = True
CELERY_TASK_EAGER_PROPAGATES = True

# ─── Email prints to console ─────────────────────────────────────────────────
EMAIL_BACKEND = "django.core.mail.backends.console.EmailBackend"

# ─── Loose throttle for local testing ────────────────────────────────────────
REST_FRAMEWORK['DEFAULT_THROTTLE_CLASSES'] = []
REST_FRAMEWORK['DEFAULT_THROTTLE_RATES'] = {}

# ─── Dev: any authenticated user can hit any endpoint ─────────────────────────
# This means PLATFORM_ADMIN (the admin superuser) can access tenant APIs too.
REST_FRAMEWORK['DEFAULT_PERMISSION_CLASSES'] = [
    'rest_framework.permissions.IsAuthenticated',
]

# ─── Disable Axes brute-force in dev (speeds up login) ───────────────────────
AUTHENTICATION_BACKENDS = [
    "django.contrib.auth.backends.ModelBackend",
]
AXES_ENABLED = False

# ─── Faster passwords in dev (bcrypt rounds) ─────────────────────────────────
PASSWORD_HASHERS = [
    "django.contrib.auth.hashers.MD5PasswordHasher",  # instant — dev only
]

# ─── CORS: allow all origins locally ─────────────────────────────────────────
CORS_ALLOW_ALL_ORIGINS = True

# ─── Static/media served by Django directly ──────────────────────────────────
STATICFILES_STORAGE = "django.contrib.staticfiles.storage.StaticFilesStorage"

# ─── Swagger / OpenAPI (drf-spectacular) ────────────────────────────────────
SPECTACULAR_SETTINGS = {
    'TITLE': 'SubRive Gym SaaS — API',
    'DESCRIPTION': (
        'REST API for SubRive — a multi-tenant gym management SaaS platform.\n\n'
        '**Authentication:** Bearer JWT (access token in Authorization header)\n\n'
        '**Base URL:** `http://localhost:8000`\n\n'
        'All endpoints except `/api/v1/auth/login/` require a valid JWT token.'
    ),
    'VERSION': '1.0.0',
    'SERVE_INCLUDE_SCHEMA': False,
    'CONTACT': {'name': 'SubRive Team', 'email': 'admin@atlascore.io'},
    'LICENSE': {'name': 'Proprietary'},
    'SWAGGER_UI_SETTINGS': {
        'deepLinking': True,
        'persistAuthorization': True,
        'displayOperationId': False,
        'defaultModelsExpandDepth': 1,
    },
    'COMPONENT_SPLIT_REQUEST': True,
    'SORT_OPERATIONS': False,
    'TAGS': [
        {'name': 'Auth',         'description': 'Authentication & user management'},
        {'name': 'Members',      'description': 'Gym members'},
        {'name': 'Billing',      'description': 'Invoices & payments'},
        {'name': 'Coupons',      'description': 'Discount coupons'},
        {'name': 'Attendance',   'description': 'Check-ins & check-outs'},
        {'name': 'Classes',      'description': 'Group fitness classes & bookings'},
        {'name': 'Sessions',     'description': 'Personal training sessions'},
        {'name': 'Fitness',      'description': 'Fitness measurements'},
        {'name': 'Contracts',    'description': 'Digital contracts'},
        {'name': 'POS',          'description': 'Point of sale'},
        {'name': 'Reports',      'description': 'Analytics & reports'},
        {'name': 'Notifications','description': 'Announcements & notifications'},
    ],
}

