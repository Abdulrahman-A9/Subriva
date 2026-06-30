from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.shortcuts import get_object_or_404
from django.utils import timezone
from .models import GymClass, ClassSchedule, ClassBooking
from .serializers import GymClassSerializer, ClassScheduleSerializer, ClassBookingSerializer
from apps.core.pagination import StandardResultsPagination


# ─── Gym Classes ─────────────────────────────────────────────────────────────

class GymClassListView(APIView):
    def get(self, request):
        qs = GymClass.objects.select_related('instructor')
        if request.query_params.get('active') == 'true':
            qs = qs.filter(is_active=True)
        return Response(GymClassSerializer(qs, many=True).data)

    def post(self, request):
        serializer = GymClassSerializer(data=request.data)
        if serializer.is_valid():
            obj = serializer.save()
            return Response(GymClassSerializer(obj).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class GymClassDetailView(APIView):
    def get_object(self, pk):
        return get_object_or_404(GymClass.objects.select_related('instructor'), pk=pk)

    def get(self, request, pk):
        return Response(GymClassSerializer(self.get_object(pk)).data)

    def patch(self, request, pk):
        obj = self.get_object(pk)
        serializer = GymClassSerializer(obj, data=request.data, partial=True)
        if serializer.is_valid():
            return Response(GymClassSerializer(serializer.save()).data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        self.get_object(pk).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ─── Class Schedules ─────────────────────────────────────────────────────────

class ClassScheduleListView(APIView):
    def get(self, request):
        qs = ClassSchedule.objects.select_related('gym_class', 'gym_class__instructor')
        # Filters
        gym_class_id = request.query_params.get('gym_class')
        if gym_class_id:
            qs = qs.filter(gym_class_id=gym_class_id)
        date_from = request.query_params.get('date_from')
        date_to   = request.query_params.get('date_to')
        if date_from:
            qs = qs.filter(date__gte=date_from)
        if date_to:
            qs = qs.filter(date__lte=date_to)
        st = request.query_params.get('status')
        if st:
            qs = qs.filter(status=st)
        if not date_from and not date_to:
            # Default: upcoming 30 days
            qs = qs.filter(date__gte=timezone.now().date())

        paginator = StandardResultsPagination()
        page = paginator.paginate_queryset(qs, request)
        return paginator.get_paginated_response(ClassScheduleSerializer(page, many=True).data)

    def post(self, request):
        serializer = ClassScheduleSerializer(data=request.data)
        if serializer.is_valid():
            obj = serializer.save()
            return Response(ClassScheduleSerializer(obj).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ClassScheduleDetailView(APIView):
    def get_object(self, pk):
        return get_object_or_404(
            ClassSchedule.objects.select_related('gym_class', 'gym_class__instructor'), pk=pk
        )

    def get(self, request, pk):
        return Response(ClassScheduleSerializer(self.get_object(pk)).data)

    def patch(self, request, pk):
        obj = self.get_object(pk)
        serializer = ClassScheduleSerializer(obj, data=request.data, partial=True)
        if serializer.is_valid():
            return Response(ClassScheduleSerializer(serializer.save()).data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        self.get_object(pk).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ClassScheduleStatusView(APIView):
    """POST /api/v1/classes/schedules/<id>/complete|cancel/"""

    def post(self, request, pk, action):
        schedule = get_object_or_404(ClassSchedule, pk=pk)
        if action == 'complete':
            schedule.status = ClassSchedule.Status.COMPLETED
        elif action == 'cancel':
            schedule.status = ClassSchedule.Status.CANCELLED
        else:
            return Response({'error': 'Invalid action'}, status=status.HTTP_400_BAD_REQUEST)
        schedule.save(update_fields=['status'])
        return Response(ClassScheduleSerializer(schedule).data)


# ─── Bookings ────────────────────────────────────────────────────────────────

class ClassBookingListView(APIView):
    """List bookings (staff) or create booking"""

    def get(self, request):
        qs = ClassBooking.objects.select_related(
            'member', 'schedule', 'schedule__gym_class'
        )
        schedule_id = request.query_params.get('schedule')
        if schedule_id:
            qs = qs.filter(schedule_id=schedule_id)
        member_id = request.query_params.get('member')
        if member_id:
            qs = qs.filter(member_id=member_id)
        st = request.query_params.get('status')
        if st:
            qs = qs.filter(status=st)

        paginator = StandardResultsPagination()
        page = paginator.paginate_queryset(qs, request)
        return paginator.get_paginated_response(ClassBookingSerializer(page, many=True).data)

    def post(self, request):
        data = request.data.copy() if hasattr(request.data, 'copy') else dict(request.data)
        # Auto-set member from JWT if not provided (portal self-booking)
        if not data.get('member') and hasattr(request.user, 'member_profile'):
            try:
                data['member'] = str(request.user.member_profile.id)
            except Exception:
                pass
        serializer = ClassBookingSerializer(data=data)
        if serializer.is_valid():
            obj = serializer.save()
            return Response(ClassBookingSerializer(obj).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ClassBookingDetailView(APIView):
    """PATCH (mark attended/no-show/cancel) / DELETE"""

    def get_object(self, pk):
        return get_object_or_404(
            ClassBooking.objects.select_related('member', 'schedule', 'schedule__gym_class'),
            pk=pk
        )

    def patch(self, request, pk):
        booking = self.get_object(pk)
        new_status = request.data.get('status')
        if new_status:
            booking.status = new_status
            if new_status == ClassBooking.Status.CANCELLED:
                from django.utils import timezone
                booking.cancelled_at = timezone.now()
            booking.save()
        return Response(ClassBookingSerializer(booking).data)

    def delete(self, request, pk):
        self.get_object(pk).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ─── Member-facing: my bookings ──────────────────────────────────────────────

class MyBookingsView(APIView):
    """GET /api/v1/classes/my-bookings/ — bookings for the logged-in member"""

    def get(self, request):
        try:
            member = request.user.member_profile
        except Exception:
            return Response({'results': [], 'pagination': {}})

        qs = ClassBooking.objects.filter(member=member).select_related(
            'schedule', 'schedule__gym_class'
        ).order_by('-schedule__date', '-schedule__start_time')

        paginator = StandardResultsPagination()
        page = paginator.paginate_queryset(qs, request)
        return paginator.get_paginated_response(ClassBookingSerializer(page, many=True).data)
