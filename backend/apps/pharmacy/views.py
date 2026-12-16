from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.common.exceptions import DispensingError
from apps.common.viewsets import FacilityScopedViewSet
from apps.pharmacy.models import (
    Dispensation,
    InventoryBatch,
    Medicine,
    MedicineListing,
    Pharmacy,
    Prescription,
)
from apps.pharmacy.serializers import (
    DispenseSerializer,
    DispensationSerializer,
    InventoryBatchSerializer,
    MedicineListingSerializer,
    MedicineSerializer,
    PharmacySerializer,
    PrescriptionCreateSerializer,
    PrescriptionSerializer,
)
from apps.pharmacy.services import (
    dispense_prescription,
    refresh_stale_flags,
    send_prescription_to_pharmacy,
)
from apps.users.constants import Role as RoleChoices
from apps.users.permissions import require_roles
from apps.users.services import acting_staff_for_user, user_has_role


class PharmacyViewSet(viewsets.ModelViewSet):
    queryset = Pharmacy.objects.all()
    serializer_class = PharmacySerializer
    search_fields = ["name", "license_number", "district"]

    def get_permissions(self):
        if self.action in {"create", "update", "partial_update", "destroy"}:
            return [require_roles(RoleChoices.ADMINISTRATOR)()]
        return [IsAuthenticated()]


class MedicineViewSet(viewsets.ModelViewSet):
    queryset = Medicine.objects.all()
    serializer_class = MedicineSerializer
    search_fields = ["name", "generic_name", "nda_code"]
    filterset_fields = ["form"]

    def get_permissions(self):
        if self.action in {"create", "update", "partial_update", "destroy"}:
            return [require_roles(RoleChoices.ADMINISTRATOR, RoleChoices.PHARMACIST)()]
        return [IsAuthenticated()]


class PrescriptionViewSet(FacilityScopedViewSet):
    queryset = Prescription.objects.select_related(
        "encounter", "encounter__patient", "prescriber", "target_pharmacy"
    )
    serializer_class = PrescriptionSerializer
    facility_field = "encounter__facility"
    filterset_fields = ["dispensing_status", "prescriber", "target_pharmacy"]

    def get_serializer_class(self):
        if self.action == "create":
            return PrescriptionCreateSerializer
        return PrescriptionSerializer

    def get_permissions(self):
        if self.action == "create":
            return [require_roles(RoleChoices.DOCTOR)()]
        if self.action in {"update", "partial_update", "destroy"}:
            return [require_roles(RoleChoices.DOCTOR)()]
        return [IsAuthenticated()]

    @action(detail=True, methods=["post"], url_path="send-to-pharmacy")
    def send_to_pharmacy(self, request, pk=None):
        prescription = self.get_object()
        pharmacy_id = request.data.get("pharmacy")
        pharmacy = Pharmacy.objects.filter(pk=pharmacy_id).first()
        if pharmacy is None:
            return Response(
                {"detail": "A valid pharmacy is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            sent = send_prescription_to_pharmacy(
                prescription, pharmacy, staff=acting_staff_for_user(request.user)
            )
        except DispensingError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_409_CONFLICT)
        return Response(PrescriptionSerializer(sent).data)

    @action(detail=True, methods=["post"], url_path="dispense")
    def dispense(self, request, pk=None):
        prescription = self.get_object()
        serializer = DispenseSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        try:
            dispensation = dispense_prescription(
                prescription=prescription,
                pharmacy=data["pharmacy"],
                items=data["items"],
                partial=data.get("partial", False),
                notes=data.get("notes", ""),
                staff=acting_staff_for_user(request.user),
            )
        except DispensingError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_409_CONFLICT)
        return Response(
            DispensationSerializer(dispensation).data, status=status.HTTP_201_CREATED
        )


class MedicineListingViewSet(viewsets.ModelViewSet):
    queryset = MedicineListing.objects.select_related("pharmacy", "medicine")
    serializer_class = MedicineListingSerializer
    filterset_fields = ["pharmacy", "medicine", "is_stale"]

    def get_queryset(self):
        qs = super().get_queryset()
        include_stale = self.request.query_params.get("include_stale") == "true"
        privileged = user_has_role(
            self.request.user, RoleChoices.PHARMACIST, RoleChoices.ADMINISTRATOR
        )
        if not (include_stale and privileged):
            qs = qs.filter(is_stale=False)
        return qs

    def get_permissions(self):
        if self.action in {"create", "update", "partial_update", "destroy"}:
            return [require_roles(RoleChoices.PHARMACIST, RoleChoices.ADMINISTRATOR)()]
        return [IsAuthenticated()]

    @action(detail=False, methods=["post"], url_path="refresh-stale")
    def refresh_stale(self, request):
        result = refresh_stale_flags()
        return Response(result)


class InventoryBatchViewSet(viewsets.ModelViewSet):
    queryset = InventoryBatch.objects.select_related("pharmacy", "medicine")
    serializer_class = InventoryBatchSerializer
    filterset_fields = ["pharmacy", "medicine"]

    def get_permissions(self):
        if self.action in {"create", "update", "partial_update", "destroy"}:
            return [require_roles(RoleChoices.PHARMACIST, RoleChoices.ADMINISTRATOR)()]
        return [IsAuthenticated()]


class DispensationViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Dispensation.objects.select_related(
        "prescription", "pharmacy", "dispensed_by"
    )
    serializer_class = DispensationSerializer
    filterset_fields = ["prescription", "pharmacy"]
