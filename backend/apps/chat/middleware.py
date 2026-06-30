"""
apps/chat/middleware.py

Custom ASGI/Channels middleware that authenticates WebSocket connections
using a JWT access token passed as a query string parameter:
    ?token=<JWT_ACCESS_TOKEN>

Usage in asgi.py:
    "websocket": JwtAuthMiddleware(URLRouter(websocket_urlpatterns))
"""

from urllib.parse import parse_qs
from channels.db import database_sync_to_async
from django.contrib.auth.models import AnonymousUser


@database_sync_to_async
def get_user_from_token(token_str):
    """Validate JWT access token and return the User, or AnonymousUser."""
    try:
        from rest_framework_simplejwt.tokens import UntypedToken
        from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
        from rest_framework_simplejwt.backends import TokenBackend
        from django.conf import settings
        from django.contrib.auth import get_user_model

        User = get_user_model()

        # Validate + decode
        UntypedToken(token_str)
        tb = TokenBackend(
            algorithm=settings.SIMPLE_JWT.get('ALGORITHM', 'HS256'),
            signing_key=settings.SIMPLE_JWT.get('SIGNING_KEY', settings.SECRET_KEY),
        )
        decoded = tb.decode(token_str, verify=True)
        user_id = decoded.get('user_id')
        return User.objects.get(pk=user_id)

    except Exception:
        return AnonymousUser()


class JwtAuthMiddleware:
    """ASGI middleware that injects an authenticated User into the WS scope."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        # Only apply to WebSocket connections
        if scope['type'] == 'websocket':
            query_string = scope.get('query_string', b'').decode()
            params = parse_qs(query_string)
            token = params.get('token', [None])[0]

            if token:
                scope['user'] = await get_user_from_token(token)
            else:
                scope['user'] = AnonymousUser()

        return await self.app(scope, receive, send)
