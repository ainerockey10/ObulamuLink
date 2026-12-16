from django.db.models import Q
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.common.viewsets import FacilityScopedViewSet
from apps.patients.models import Consent, Patient
from apps.patients.serializers import (
    ConsentSerializer,
    PatientRegisterSerializer,
    PatientSerializer,
)
from apps.patients.services import nin_hash_value, revoke_consent
from apps.users.constants import Role as RoleChoices
from apps.users.permissions import require_roles
from apps.users.services import acting_staff_for_user


class PatientViewSet(FacilityScopedViewSet):
    queryset = Patient.objects.select_related("registered_facility")
    serializer_class = PatientSerializer
    facility_field = "registered_facility"
    search_fields = ["legal_name", "phone", "temporary_id"]
    filterset_fields = ["nin_status", "active", "registered_facility"]

    def get_serializer_class(self):
        if self.action == "create":
            return PatientRegisterSerializer
        return PatientSerializer

    def get_permissions(self):
        if self.action == "create":
            return [
                require_roles(
                    RoleChoices.RECEPTIONIST,
                    RoleChoices.ADMINISTRATOR,
                    RoleChoices.DOCTOR,
                )()
            ]
        return super().get_permissions()

    @action(detail=False, methods=["get"], url_path="search")
    def search_patient(self, request):
        """Reception search by name, phone, temporary ID or NIN (via HMAC)."""
        query = (request.query_params.get("q") or "").strip()
        if not query:
            return Response([], status=status.HTTP_200_OK)
        qs = self.get_queryset()
        conditions = Q(
            legal_name__icontains=query
        ) | Q(phone__icontains=query) | Q(temporary_id__icontains=query)
        hashed = nin_hash_value(query)
        if hashed:
            conditions |= Q(nin_hash=hashed)
        page = self.paginate_queryset(qs.filter(conditions).distinct())
        serializer = PatientSerializer(page if page is not None else qs.filter(conditions), many=True)
        if page is not None:
            return self.get_paginated_response(serializer.data)
        return Response(serializer.data)


class ConsentViewSet(FacilityScopedViewSet):
    queryset = Consent.objects.select_related("patient", "captured_by")
    serializer_class = ConsentSerializer
    facility_field = "patient__registered_facility"
    filterset_fields = ["patient", "sharing_scope"]

    def perform_create(self, serializer):
        serializer.save(captured_by=acting_staff_for_user(self.request.user))

    @action(detail=True, methods=["post"], url_path="revoke")
    def revoke(self, request, pk=None):
        consent = self.get_object()
        revoke_consent(consent, staff=acting_staff_for_user(request.user))
        return Response(self.get_serializer(consent).data)
