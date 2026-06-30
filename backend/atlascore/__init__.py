"""AtlasCore package — load Celery on startup (optional in dev)"""
try:
    from .celery import app as celery_app
    __all__ = ('celery_app',)
except Exception:
    # Celery not available in local dev (SQLite/no-broker mode)
    celery_app = None
    __all__ = ()
