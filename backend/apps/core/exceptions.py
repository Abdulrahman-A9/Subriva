"""
Unified exception handler — consistent error format across all APIs
"""
from rest_framework.views import exception_handler
from rest_framework.response import Response
from rest_framework import status
import logging

logger = logging.getLogger('atlascore')


def custom_exception_handler(exc, context):
    response = exception_handler(exc, context)

    if response is not None:
        error_data = {
            'success': False,
            'error': {
                'status_code': response.status_code,
                'message': _extract_message(response.data),
                'details': response.data,
            }
        }
        response.data = error_data

    else:
        # Unhandled exception — log it, return 500
        logger.exception(f"Unhandled exception: {exc} in {context.get('view')}")
        response = Response(
            {
                'success': False,
                'error': {
                    'status_code': 500,
                    'message': 'An unexpected error occurred. Please try again.',
                    'details': {},
                }
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    return response


def _extract_message(data):
    if isinstance(data, dict):
        if 'detail' in data:
            return str(data['detail'])
        if 'non_field_errors' in data:
            return str(data['non_field_errors'][0])
        # Return first error message
        for key, value in data.items():
            if isinstance(value, list) and value:
                return f"{key}: {value[0]}"
    if isinstance(data, list) and data:
        return str(data[0])
    return str(data)
