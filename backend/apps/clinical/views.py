from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.clinical.constants import NoteStatus
from apps.clinical.models import Encounter, LabOrder, LabResult, SOAPNote
from apps.clinical.serializers import (
    EncounterSerializer,
    LabOrderSerializer,
    LabResultSerializer,
    SOAPNoteDraftSerializer,
    SOAPNoteSerializer,
    VitalSignsSerializer,
)
from apps.clinical.services import (
    correct_signed_note,
    create_lab_order,
    record_lab_result,
    record_vitals,
    sign_soap_note,
)
from apps.common.exceptions import ClinicalStateError, DomainError
from apps.common.viewsets import FacilityScopedViewSet
from apps.users.constants import Role as RoleChoices
from apps.users.permissions import require_roles
from apps.users.services import acting_staff_for_user


class EncounterViewSet(FacilityScopedViewSet):
    queryset = Encounter.objects.select_related(
        "patient", "clinician", "facility", "appointment"
    ).prefetch_related("vitals", "soap_notes")
    serializer_class = EncounterSerializer
    search_fields = ["patient__legal_name", "symptoms", "diagnosis"]
    filterset_fields = ["patient", "facility", "status", "triage_category", "clinician"]

    @action(detail=True, methods=["post"], url_path="vitals")
    def add_vitals(self, request, pk=None):
        encounter = self.get_object()
        serializer = VitalSignsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            vitals = record_vitals(
                encounter,
                data=serializer.validated_data,
                staff=acting_staff_for_user(request.user),
            )
        except ClinicalStateError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(VitalSignsSerializer(vitals).data, status=status.HTTP_201_CREATED)


class SOAPNoteViewSet(viewsets.ModelViewSet):
    queryset = SOAPNote.objects.select_related("encounter", "signed_by")
    serializer_class = SOAPNoteSerializer
    filterset_fields = ["encounter", "status", "version"]

    def get_serializer_class(self):
        if self.action == "create":
            return SOAPNoteDraftSerializer
        return SOAPNoteSerializer

    def get_permissions(self):
        if self.action in {"create", "sign", "correct"}:
            return [require_roles(RoleChoices.DOCTOR)()]
        if self.action in {"update", "partial_update", "destroy"}:
            # Signed notes are immutable; draft edits go through save_soap_draft.
            return [require_roles(RoleChoices.DOCTOR)()]
        return [IsAuthenticated()]

    def destroy(self, request, *args, **kwargs):
        # Historical signed clinical notes are never deleted. Corrections are
        # added as new versions via the `correct` action.
        note = self.get_object()
        if note.status == NoteStatus.SIGNED:
            return Response(
                {"detail": "Signed notes cannot be deleted; create a correction."},
                status=status.HTTP_409_CONFLICT,
            )
        return super().destroy(request, *args, **kwargs)

    @action(detail=True, methods=["post"], url_path="sign")
    def sign(self, request, pk=None):
        note = self.get_object()
        try:
            signed = sign_soap_note(
                note, staff=acting_staff_for_user(request.user)
            )
        except ClinicalStateError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_409_CONFLICT)
        return Response(SOAPNoteSerializer(signed).data)

    @action(detail=True, methods=["post"], url_path="correct")
    def correct(self, request, pk=None):
        note = self.get_object()
        data = {
            key: request.data.get(key, "")
            for key in ("subjective", "objective", "assessment", "plan", "diagnosis")
        }
        try:
            revision = correct_signed_note(
                note, data=data, staff=acting_staff_for_user(request.user)
            )
        except ClinicalStateError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_409_CONFLICT)
        return Response(
            SOAPNoteSerializer(revision).data, status=status.HTTP_201_CREATED
        )


class LabOrderViewSet(FacilityScopedViewSet):
    queryset = LabOrder.objects.select_related("encounter", "requesting_clinician")
    serializer_class = LabOrderSerializer
    facility_field = "encounter__facility"
    filterset_fields = ["encounter", "status", "test_code"]

    def perform_create(self, serializer):
        encounter = serializer.validated_data.pop("encounter")
        created = create_lab_order(
            encounter,
            requesting_clinician=acting_staff_for_user(self.request.user),
            **serializer.validated_data,
        )
        serializer.instance = created

    def get_permissions(self):
        if self.action == "create":
            return [require_roles(RoleChoices.DOCTOR)()]
        return [IsAuthenticated()]


class LabResultViewSet(viewsets.ModelViewSet):
    queryset = LabResult.objects.select_related("lab_order", "lab_staff")
    serializer_class = LabResultSerializer
    filterset_fields = ["lab_order", "verified"]

    def get_permissions(self):
        if self.action in {"create", "update", "partial_update", "destroy"}:
            return [require_roles(RoleChoices.DOCTOR, RoleChoices.TRIAGE_NURSE)()]
        return [IsAuthenticated()]

    def perform_create(self, serializer):
        order = serializer.validated_data.pop("lab_order")
        data = dict(serializer.validated_data)
        verified = data.pop("verified", False)
        created = record_lab_result(
            order,
            lab_staff=acting_staff_for_user(self.request.user),
            verify=verified,
            **data,
        )
        serializer.instance = created
