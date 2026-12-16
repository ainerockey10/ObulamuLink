from rest_framework import serializers

from apps.clinical.models import Encounter
from apps.pharmacy.constants import DispensingStatus, Formulation
from apps.pharmacy.models import (
    Dispensation,
    InventoryBatch,
    Medicine,
    MedicineListing,
    Pharmacy,
    Prescription,
)
from apps.pharmacy.services import create_prescription


class PharmacySerializer(serializers.ModelSerializer):
    class Meta:
        model = Pharmacy
        fields = [
            "id", "name", "license_number", "district", "address", "phone",
            "facility", "is_active", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


class MedicineSerializer(serializers.ModelSerializer):
    class Meta:
        model = Medicine
        fields = [
            "id", "name", "nda_code", "generic_name", "strength", "form",
            "description", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


class PrescriptionSerializer(serializers.ModelSerializer):
    patient_name = serializers.CharField(source="encounter.patient.legal_name", read_only=True)
    status_label = serializers.CharField(source="get_dispensing_status_display", read_only=True)

    class Meta:
        model = Prescription
        fields = [
            "id", "encounter", "patient_name", "prescriber", "nda_generic_code",
            "brand", "strength", "form", "dose", "frequency", "duration_days",
            "safety_override", "safety_override_reason", "target_pharmacy",
            "dispensing_status", "status_label", "notes", "created_at", "updated_at",
        ]
        read_only_fields = [
            "id", "dispensing_status", "target_pharmacy", "created_at", "updated_at",
        ]


class PrescriptionCreateSerializer(serializers.Serializer):
    encounter = serializers.PrimaryKeyRelatedField(queryset=Encounter.objects.all())
    nda_generic_code = serializers.CharField(max_length=64)
    brand = serializers.CharField(max_length=120, required=False, allow_blank=True, default="")
    strength = serializers.CharField(max_length=64)
    form = serializers.ChoiceField(choices=Formulation.choices)
    dose = serializers.CharField(max_length=64)
    frequency = serializers.CharField(max_length=64)
    duration_days = serializers.IntegerField(min_value=1)
    safety_override = serializers.BooleanField(default=False)
    safety_override_reason = serializers.CharField(
        required=False, allow_blank=True, default=""
    )
    notes = serializers.CharField(required=False, allow_blank=True, default="")

    def create(self, validated_data):
        from apps.users.services import acting_staff_for_user

        request = self.context.get("request")
        prescriber = acting_staff_for_user(request.user) if request else None
        return create_prescription(prescriber=prescriber, **validated_data)


class MedicineListingSerializer(serializers.ModelSerializer):
    pharmacy_name = serializers.CharField(source="pharmacy.name", read_only=True)
    medicine_name = serializers.CharField(source="medicine.generic_name", read_only=True)
    is_stale = serializers.BooleanField(read_only=True)

    class Meta:
        model = MedicineListing
        fields = [
            "id", "pharmacy", "pharmacy_name", "medicine", "medicine_name",
            "nda_code", "formulation", "package_details", "stock_qty",
            "price_ugx", "wholesale_ref", "submitted_at", "is_stale",
            "updated_at", "created_at",
        ]
        read_only_fields = [
            "id", "submitted_at", "is_stale", "updated_at", "created_at",
        ]


class InventoryBatchSerializer(serializers.ModelSerializer):
    class Meta:
        model = InventoryBatch
        fields = [
            "id", "pharmacy", "medicine", "batch_number", "quantity",
            "expiry_date", "received_at", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "received_at", "created_at", "updated_at"]


class DispenseSerializer(serializers.Serializer):
    """Input for the dispensing service."""

    pharmacy = serializers.PrimaryKeyRelatedField(queryset=Pharmacy.objects.all())
    items = serializers.ListField(child=serializers.DictField(), allow_empty=False)
    partial = serializers.BooleanField(default=False)
    notes = serializers.CharField(required=False, allow_blank=True, default="")


class DispensationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Dispensation
        fields = [
            "id", "prescription", "pharmacy", "dispensed_by", "dispensed_at",
            "items", "notes", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "dispensed_at", "created_at", "updated_at"]
