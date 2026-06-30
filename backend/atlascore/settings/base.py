"""
AtlasCore SaaS Engine
Base Settings � Schema-Per-Tenant | Enterprise Security
"""

from pathlib import Path
from datetime import timedelta
from decouple import config

BASE_DIR = Path(__file__).resolve().parent.parent.parent

SECRET_KEY = config("SECRET_KEY")

# =============================================================================
# DJANGO-TENANTS: Shared vs Tenant Apps
# SHARED_APPS  ? live in the PUBLIC schema (platform-level data)
# TENANT_APPS  ? get their own schema per tenant (tenant-level data)
# =============================================================================

SHARED_APPS = [
    "django_tenants",                           # MUST be first

    # Django contrib (shared schema)
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",

    # Third-party shared
    "rest_framework",
    "rest_framework_simplejwt",
    "rest_framework_simplejwt.token_blacklist",
    "corsheaders",
    "django_filters",
    "drf_spectacular",
    "axes",
    "django_celery_beat",
    "django_celery_results",
    "django_prometheus",

    # Platform-only apps (live in public schema)
    "apps.platform",        # Tenants + Domains + Plans
    "apps.core",            # User model (shared), AuditLog, Notification
    "apps.authentication",  # Auth endpoints (shared)
]

TENANT_APPS = [
    # These exist separately inside EACH tenant schema
    "django.contrib.contenttypes",

    # Business logic apps (per tenant)
    "apps.gyms",
    "apps.members",
    "apps.billing",
    "apps.notifications",
    "apps.reports",
    "apps.files",

    # Phase 1 additions
    "apps.sessions",    # Training sessions & trainer assignments
    "apps.classes",     # Gym classes & member bookings
    "apps.fitness",     # Body measurements
    "apps.contracts",   # Digital member contracts
    "apps.pos",         # Point of Sale
]

INSTALLED_APPS = list(dict.fromkeys(SHARED_APPS + TENANT_APPS))

# ??? Tenant Config ????????????????????????????????????????????????????????????
TENANT_MODEL          = "platform.Tenant"
TENANT_DOMAIN_MODEL   = "platform.Domain"

# Routing: separate URL conf for tenant vs public requests
PUBLIC_SCHEMA_URLCONF = "atlascore.urls_public"
ROOT_URLCONF          = "atlascore.urls_tenant"

# django-tenants uses its own DB engine wrapper
DATABASES = {
    "default": {
        "ENGINE":   "django_tenants.postgresql_backend",
        "NAME":     config("DB_NAME",     default="atlascore_db"),
        "USER":     config("DB_USER",     default="atlascore_user"),
        "PASSWORD": config("DB_PASSWORD", default=""),
        "HOST":     config("DB_HOST",     default="localhost"),
        "PORT":     config("DB_PORT",     default="5432"),
        "OPTIONS": {
            "connect_timeout": 10,
            # Enable server-side cursor for large result sets (avoid memory spikes)
            "options": "-c default_transaction_isolation=read committed",
        },
        # Persistent connections — skips TCP handshake + auth on every request
        "CONN_MAX_AGE": 300,          # 5 min (was 60s)
        "CONN_HEALTH_CHECKS": True,   # verify connection is alive before reuse
        # Atomic requests — wrap each request in a transaction for consistency
        "ATOMIC_REQUESTS": True,
    }
}

DATABASE_ROUTERS = ["django_tenants.routers.TenantSyncRouter"]

# =============================================================================
# MIDDLEWARE ORDER IS CRITICAL with django-tenants
# TenantMainMiddleware MUST come before SessionMiddleware & CommonMiddleware
# =============================================================================

MIDDLEWARE = [
    # 1. Prometheus must be absolutely first for accurate metrics
    "django_prometheus.middleware.PrometheusBeforeMiddleware",

    # 2. Tenant resolution � determines schema for all subsequent code
    "django_tenants.middleware.main.TenantMainMiddleware",

    # 3. Standard Django security
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",

    # 4. Brute-force protection
    "axes.middleware.AxesMiddleware",

    # 5. Rate limiting per tenant/user (custom)
    "apps.core.middleware.TenantRateLimitMiddleware",

    # 6. Security audit (logs suspicious patterns)
    "apps.core.middleware.SecurityAuditMiddleware",

    # 7. Prometheus end
    "django_prometheus.middleware.PrometheusAfterMiddleware",
]

# ??? Templates ???????????????????????????????????????????????????????????????
TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [BASE_DIR / "templates"],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "atlascore.wsgi.application"

# ??? Auth ?????????????????????????????????????????????????????????????????????
AUTH_USER_MODEL = "core.User"

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator", "OPTIONS": {"min_length": 10}},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

PASSWORD_HASHERS = [
    "django.contrib.auth.hashers.Argon2PasswordHasher",
    "django.contrib.auth.hashers.PBKDF2PasswordHasher",
]

AUTHENTICATION_BACKENDS = [
    "axes.backends.AxesStandaloneBackend",
    "django.contrib.auth.backends.ModelBackend",
]

# ??? REST Framework ???????????????????????????????????????????????????????????
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ],
    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.IsAuthenticated",
    ],
    "DEFAULT_FILTER_BACKENDS": [
        "django_filters.rest_framework.DjangoFilterBackend",
        "rest_framework.filters.SearchFilter",
        "rest_framework.filters.OrderingFilter",
    ],
    "DEFAULT_PAGINATION_CLASS": "apps.core.pagination.StandardResultsPagination",
    "PAGE_SIZE": 20,
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "DEFAULT_RENDERER_CLASSES": [
        "rest_framework.renderers.JSONRenderer",
    ],
    "DEFAULT_THROTTLE_CLASSES": [
        "apps.core.throttling.TenantAnonThrottle",
        "apps.core.throttling.TenantUserThrottle",
    ],
    "DEFAULT_THROTTLE_RATES": {
        "tenant_anon": "20/minute",
        "tenant_user": "120/minute",
        "auth": "5/minute",
        "auth_2fa": "10/minute",
    },
    "EXCEPTION_HANDLER": "apps.core.exceptions.custom_exception_handler",
}

# ??? JWT ??????????????????????????????????????????????????????????????????????
SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME":  timedelta(minutes=config("ACCESS_TOKEN_LIFETIME_MINUTES", default=15, cast=int)),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=config("REFRESH_TOKEN_LIFETIME_DAYS", default=7, cast=int)),
    "ROTATE_REFRESH_TOKENS":  True,
    "BLACKLIST_AFTER_ROTATION": True,
    "UPDATE_LAST_LOGIN": True,
    "ALGORITHM": "HS256",
    "AUTH_HEADER_TYPES": ("Bearer",),
    "AUTH_TOKEN_CLASSES": ("rest_framework_simplejwt.tokens.AccessToken",),
    # Add tenant schema to token claims for extra safety
    "TOKEN_OBTAIN_SERIALIZER": "apps.authentication.serializers.TenantTokenObtainPairSerializer",
}

# ??? Cache & Redis ????????????????????????????????????????????????????????????
REDIS_URL = config("REDIS_URL", default="redis://localhost:6379/0")

CACHES = {
    "default": {
        "BACKEND": "django_redis.cache.RedisCache",
        "LOCATION": REDIS_URL,
        "OPTIONS": {
            "CLIENT_CLASS": "django_redis.client.DefaultClient",
            "CONNECTION_POOL_KWARGS": {
                "max_connections": 200,      # was 100 — handle more concurrent workers
                "socket_keepalive": True,
                "socket_keepalive_options": {},
                "socket_connect_timeout": 5,
                "socket_timeout": 5,
            },
            "SERIALIZER": "django_redis.serializers.msgpack.MSGPackSerializer",  # faster than pickle
            "IGNORE_EXCEPTIONS": True,       # degrade gracefully if Redis is down
        },
        "KEY_PREFIX": "atlascore",
        "TIMEOUT": 300,                      # default TTL 5 min
    }
}

SESSION_ENGINE = "django.contrib.sessions.backends.cache"
SESSION_CACHE_ALIAS = "default"
SESSION_COOKIE_AGE = 60 * 60 * 24 * 7  # 7 days
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = "Lax"

# ??? Celery ???????????????????????????????????????????????????????????????????
CELERY_BROKER_URL        = REDIS_URL
CELERY_RESULT_BACKEND    = "django-db"
CELERY_ACCEPT_CONTENT    = ["json"]
CELERY_TASK_SERIALIZER   = "json"
CELERY_RESULT_SERIALIZER = "json"
CELERY_TIMEZONE          = "Asia/Riyadh"
CELERY_BEAT_SCHEDULER    = "django_celery_beat.schedulers:DatabaseScheduler"
CELERY_TASK_ALWAYS_EAGER = False

from celery.schedules import crontab  # noqa: E402
CELERY_BEAT_SCHEDULE = {
    # Runs daily at 2:00 AM Riyadh time
    "daily-jobs-all-tenants": {
        "task":     "atlascore.tasks.run_daily_jobs_all_tenants",
        "schedule": crontab(hour=2, minute=0),
    },
    # Trial expiry warnings — run daily at 8:00 AM
    "trial-expiry-warnings": {
        "task":     "atlascore.tasks.send_trial_expiry_warnings",
        "schedule": crontab(hour=8, minute=0),
    },
    # Auto-suspend tenants with unpaid subscriptions > grace period — daily 3 AM
    "auto-suspend-unpaid": {
        "task":     "atlascore.tasks.auto_suspend_unpaid_tenants",
        "schedule": crontab(hour=3, minute=0),
    },
}

# ??? CORS ?????????????????????????????????????????????????????????????????????
CORS_ALLOW_CREDENTIALS = True
CORS_ALLOWED_ORIGINS = [
    config("FRONTEND_URL", default="http://localhost:3000"),
]

# ??? API Docs (Spectacular) ???????????????????????????????????????????????????
SPECTACULAR_SETTINGS = {
    "TITLE":       "AtlasCore SaaS Engine API",
    "DESCRIPTION": "Enterprise Multi-Tenant White-Label Subscription Platform",
    "VERSION":     "1.0.0",
    "SERVE_INCLUDE_SCHEMA": False,
    "COMPONENT_SPLIT_REQUEST": True,
}

# ??? Axes (Brute Force Protection) ???????????????????????????????????????????
AXES_FAILURE_LIMIT = 5
AXES_COOLOFF_TIME = timedelta(minutes=15)
AXES_LOCKOUT_PARAMETERS = ["ip_address", "username"]
AXES_RESET_ON_SUCCESS = True
AXES_ENABLE_ADMIN = True

# ??? Encryption (AES per-field) ???????????????????????????????????????????????
FIELD_ENCRYPTION_KEY = config("FIELD_ENCRYPTION_KEY", default="")

# ??? Storage ?????????????????????????????????????????????????????????????????
STATIC_URL  = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
STATICFILES_STORAGE = "whitenoise.storage.CompressedManifestStaticFilesStorage"
MEDIA_URL   = "/media/"
MEDIA_ROOT  = BASE_DIR / "media"

# ??? Platform Config ??????????????????????????????????????????????????????????
PLATFORM_NAME   = config("PLATFORM_NAME",   default="AtlasCore")
PLATFORM_DOMAIN = config("PLATFORM_DOMAIN", default="yourplatform.com")
FRONTEND_URL    = config("FRONTEND_URL",    default="http://localhost:3000")

# ─── Payment Gateways ────────────────────────────────────────────────────────
STRIPE_SECRET_KEY      = config("STRIPE_SECRET_KEY",      default="")
STRIPE_PUBLISHABLE_KEY = config("STRIPE_PUBLISHABLE_KEY", default="")
STRIPE_WEBHOOK_SECRET  = config("STRIPE_WEBHOOK_SECRET",  default="")

MOYASAR_SECRET_KEY      = config("MOYASAR_SECRET_KEY",      default="")
MOYASAR_PUBLISHABLE_KEY = config("MOYASAR_PUBLISHABLE_KEY", default="")
MOYASAR_WEBHOOK_SECRET  = config("MOYASAR_WEBHOOK_SECRET",  default="")
TENANT_AUTO_CREATE_SCHEMA = True

# ??? Device Sessions ??????????????????????????????????????????????????????????
DEVICE_SESSION_MAX = 5           # max concurrent sessions per user
DEVICE_SESSION_TTL_DAYS = 30     # session invalidated after 30 days inactive

# ??? Login Anomaly ????????????????????????????????????????????????????????????
ANOMALY_LOGIN_GEO_CHECK = False  # enable if IP geolocation service is configured

# ??? i18n ?????????????????????????????????????????????????????????????????????
LANGUAGE_CODE = "en-us"
LANGUAGES = [("en", "English"), ("ar", "�������")]
TIME_ZONE = "Asia/Riyadh"
USE_I18N = True
USE_TZ = True

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
