"""
AtlasCore ASGI Configuration — with Django Channels WebSocket support.
"""
import os
import django
from django.core.asgi import get_asgi_application
from channels.routing import ProtocolTypeRouter, URLRouter

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'atlascore.settings.production')

# Initialize Django BEFORE importing routing (needs app registry)
django.setup()

from apps.chat.routing import websocket_urlpatterns  # noqa: E402
from apps.chat.middleware import JwtAuthMiddleware   # noqa: E402

application = ProtocolTypeRouter({
    # Standard HTTP requests
    "http": get_asgi_application(),

    # WebSocket connections — JWT auth via query string ?token=<access>
    "websocket": JwtAuthMiddleware(
        URLRouter(websocket_urlpatterns)
    ),
})
