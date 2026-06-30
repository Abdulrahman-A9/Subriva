from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.shortcuts import get_object_or_404
from .models import ContractTemplate, MemberContract
from .serializers import (
    ContractTemplateSerializer, MemberContractSerializer,
    ContractIssueSerializer, ContractSignSerializer,
)
from apps.core.pagination import StandardResultsPagination


class ContractTemplateListView(APIView):
    def get(self, request):
        qs = ContractTemplate.objects.filter(is_active=True)
        return Response(ContractTemplateSerializer(qs, many=True).data)

    def post(self, request):
        serializer = ContractTemplateSerializer(data=request.data)
        if serializer.is_valid():
            obj = serializer.save(created_by=request.user)
            return Response(ContractTemplateSerializer(obj).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ContractTemplateDetailView(APIView):
    def get_object(self, pk):
        return get_object_or_404(ContractTemplate, pk=pk)

    def get(self, request, pk):
        return Response(ContractTemplateSerializer(self.get_object(pk)).data)

    def patch(self, request, pk):
        obj = self.get_object(pk)
        s = ContractTemplateSerializer(obj, data=request.data, partial=True)
        if s.is_valid():
            return Response(ContractTemplateSerializer(s.save()).data)
        return Response(s.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        self.get_object(pk).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class MemberContractListView(APIView):
    def get(self, request):
        qs = MemberContract.objects.select_related('member', 'template')
        member_id = request.query_params.get('member')
        if member_id:
            qs = qs.filter(member_id=member_id)
        st = request.query_params.get('status')
        if st:
            qs = qs.filter(status=st)
        paginator = StandardResultsPagination()
        page = paginator.paginate_queryset(qs, request)
        return paginator.get_paginated_response(MemberContractSerializer(page, many=True).data)

    def post(self, request):
        """Issue a new contract"""
        serializer = ContractIssueSerializer(data=request.data, context={'request': request})
        if serializer.is_valid():
            contract = serializer.save()
            return Response(MemberContractSerializer(contract).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class MemberContractDetailView(APIView):
    def get_object(self, pk):
        return get_object_or_404(MemberContract.objects.select_related('member', 'template'), pk=pk)

    def get(self, request, pk):
        return Response(MemberContractSerializer(self.get_object(pk)).data)

    def delete(self, request, pk):
        obj = self.get_object(pk)
        obj.status = MemberContract.Status.REVOKED
        obj.save(update_fields=['status'])
        return Response(status=status.HTTP_204_NO_CONTENT)


class ContractSignView(APIView):
    """POST /api/v1/contracts/<id>/sign/"""

    def post(self, request, pk):
        contract = get_object_or_404(MemberContract, pk=pk)
        if contract.status == MemberContract.Status.SIGNED:
            return Response({'error': 'العقد موقّع مسبقاً'}, status=status.HTTP_400_BAD_REQUEST)
        serializer = ContractSignSerializer(
            contract, data=request.data, context={'request': request}
        )
        if serializer.is_valid():
            contract = serializer.save()
            return Response(MemberContractSerializer(contract).data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
