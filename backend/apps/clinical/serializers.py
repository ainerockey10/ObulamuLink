from rest_framework import serializers

from apps.clinical.models import Encounter, LabOrder, LabResult, SOAPNote, VitalSigns
from apps.clinical.services import save_soap_draft


class VitalSignsSerializer(serializers.ModelSerializer):
    recorded_by_name = serializers.CharField(
        source="recorded_by.user.full_name", read_only=True
    )

    class Meta:
        model = VitalSigns
        fields = [
            "id", "encounter", "temperature_c", "bp_systolic_mmhg",
            "bp_diastolic_mmhg", "pulse_bpm", "spo2_percent", "weight_kg",
            "recorded_at", "recorded_by", "recorded_by_name", "created_at",
        ]
        read_only_fields = ["id", "recorded_at", "created_at"]


class SOAPNoteSerializer(serializers.ModelSerializer):
    signed_by_name = serializers.CharField(
        source="signed_by.user.full_name", read_only=True
    )
    can_edit = serializers.SerializerMethodField()

    class Meta:
        model = SOAPNote
        fields = [
            "id", "encounter", "subjective", "objective", "assessment", "plan",
            "diagnosis", "status", "version", "parent", "signed_by",
            "signed_by_name", "signed_at", "can_edit", "created_at", "updated_at",
        ]
        read_only_fields = [
            "id", "status", "version", "parent", "signed_by", "signed_at",
            "created_at", "updated_at",
        ]

    def get_can_edit(self, obj):
        return obj.status == "Draft"


class SOAPNoteDraftSerializer(serializers.Serializer):
    encounter = serializers.PrimaryKeyRelatedField(queryset=Encounter.objects.all())
    note = serializers.PrimaryKeyRelatedField(
        queryset=SOAPNote.objects.all(), required=False, allow_null=True
    )
    subjective = serializers.CharField(required=False, allow_blank=True, default="")
    objective = serializers.CharField(required=False, allow_blank=True, default="")
    assessment = serializers.CharField(required=False, allow_blank=True, default="")
    plan = serializers.CharField(required=False, allow_blank=True, default="")
    diagnosis = serializers.CharField(required=False, allow_blank=True, default="")

    def create(self, validated_data):
        from apps.users.services import acting_staff_for_user

        note = validated_data.pop("note", None)
        fields = ("subjective", "objective", "assessment", "plan", "diagnosis")
        data = {key: validated_data.pop(key) for key in fields}
        encounter = validated_data.pop("encounter")
        request = self.context.get("request")
        staff = acting_staff_for_user(request.user) if request else None
        return save_soap_draft(
            encounter=encounter, data=data, note=note, staff=staff
        )


class EncounterSerializer(serializers.ModelSerializer):
    patient_name = serializers.CharField(source="patient.legal_name", read_only=True)
    clinician_name = serializers.CharField(
        source="clinician.user.full_name", read_only=True
    )
    vitals = VitalSignsSerializer(many=True, read_only=True)
    soap_notes = SOAPNoteSerializer(many=True, read_only=True)
    triage_category_label = serializers.CharField(
        source="get_triage_category_display", read_only=True
    )

    class Meta:
        model = Encounter
        fields = [
            "id", "patient", "patient_name", "clinician", "clinician_name",
            "appointment", "facility", "check_in_at", "symptoms",
            "triage_category", "triage_category_label", "triage_score",
            "triage_suggested_category", "triage_confirmed_by",
            "triage_override_reason", "diagnosis", "status", "vitals",
            "soap_notes", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


class LabOrderSerializer(serializers.ModelSerializer):
    encounter = serializers.PrimaryKeyRelatedField(queryset=Encounter.objects.all())

    class Meta:
        model = LabOrder
        fields = [
            "id", "encounter", "requesting_clinician", "test_code",
            "specimen_time", "status", "notes", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "status", "created_at", "updated_at"]


class LabResultSerializer(serializers.ModelSerializer):
    class Meta:
        model = LabResult
        fields = [
            "id", "lab_order", "lab_staff", "result", "reference_range",
            "verification_time", "verified", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "verification_time", "created_at", "updated_at"]
