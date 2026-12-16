from rest_framework import serializers

from apps.facilities.models import Facility
from apps.patients.constants import Sex
from apps.patients.models import Consent, Patient
from apps.patients.services import register_patient


class PatientSerializer(serializers.ModelSerializer):
    """Read/update representation. NIN is write-only and never serialised out."""

    nin = serializers.CharField(write_only=True, required=False, allow_blank=True)
    nin_status_label = serializers.CharField(source="get_nin_status_display", read_only=True)
    display_identifier = serializers.CharField(read_only=True)

    class Meta:
        model = Patient
        fields = [
            "id", "registered_facility", "nin", "nin_status", "nin_status_label",
            "display_identifier", "temporary_id", "legal_name", "dob", "sex",
            "phone", "address", "allergies", "next_of_kin", "active",
            "merged_into", "created_at", "updated_at",
        ]
        read_only_fields = [
            "id", "nin_status", "temporary_id", "merged_into",
            "created_at", "updated_at",
        ]


class PatientRegisterSerializer(serializers.Serializer):
    """Registration delegates all identity rules to patients.services."""

    legal_name = serializers.CharField(max_length=200)
    registered_facility = serializers.PrimaryKeyRelatedField(
        queryset=Facility.objects.all(), required=False, allow_null=True
    )
    nin = serializers.CharField(required=False, allow_blank=True, default="")
    # Only trusted staff may send these; NIRA live verification is disabled
    # in the MVP and the service ignores nira_verified unless explicitly enabled.
    nira_verified = serializers.BooleanField(default=False, write_only=True)
    force_temporary = serializers.BooleanField(default=False, write_only=True)
    dob = serializers.DateField(required=False, allow_null=True)
    sex = serializers.ChoiceField(choices=Sex.choices, required=False, default=Sex.UNKNOWN)
    phone = serializers.CharField(required=False, allow_blank=True, default="")
    address = serializers.CharField(required=False, allow_blank=True, default="")
    allergies = serializers.CharField(required=False, allow_blank=True, default="")
    next_of_kin = serializers.CharField(required=False, allow_blank=True, default="")

    def create(self, validated_data):
        from apps.users.services import acting_staff_for_user

        staff = None
        request = self.context.get("request")
        if request is not None:
            staff = acting_staff_for_user(request.user)
        return register_patient(staff=staff, **validated_data)


class ConsentSerializer(serializers.ModelSerializer):
    authorised_facilities = serializers.PrimaryKeyRelatedField(
        queryset=Facility.objects.all(), many=True, required=False
    )
    is_active = serializers.BooleanField(read_only=True)
    patient_name = serializers.CharField(source="patient.legal_name", read_only=True)

    class Meta:
        model = Consent
        fields = [
            "id", "patient", "patient_name", "sharing_scope",
            "authorised_facilities", "captured_at", "captured_by",
            "signature_indicator", "revocation_at", "is_active", "notes",
            "created_at", "updated_at",
        ]
        read_only_fields = [
            "id", "captured_at", "revocation_at", "created_at", "updated_at",
        ]
