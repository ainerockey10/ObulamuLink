from rest_framework import serializers

from apps.appointments.models import Appointment, AppointmentSlot, QueueTicket
from apps.appointments.services import book_appointment


class AppointmentSlotSerializer(serializers.ModelSerializer):
    clinician_name = serializers.CharField(source="clinician.user.full_name", read_only=True)
    specialty_name = serializers.CharField(source="specialty.name", read_only=True)

    class Meta:
        model = AppointmentSlot
        fields = [
            "id", "facility", "specialty", "specialty_name", "clinician",
            "clinician_name", "start", "end", "capacity", "is_active",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


class AppointmentSerializer(serializers.ModelSerializer):
    patient_name = serializers.CharField(source="patient.legal_name", read_only=True)
    clinician_name = serializers.CharField(source="clinician.user.full_name", read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = Appointment
        fields = [
            "id", "patient", "patient_name", "clinician", "clinician_name",
            "specialty", "slot", "status", "status_label", "sms_status",
            "booked_by", "notes", "created_at", "updated_at",
        ]
        read_only_fields = [
            "id", "status", "sms_status", "created_at", "updated_at",
        ]


class AppointmentCreateSerializer(serializers.Serializer):
    """Write serializer that delegates to the transactional booking service."""

    patient = serializers.PrimaryKeyRelatedField(
        queryset=Appointment._meta.get_field("patient").related_model.objects.all()
    )
    clinician = serializers.PrimaryKeyRelatedField(
        queryset=Appointment._meta.get_field("clinician").related_model.objects.all()
    )
    specialty = serializers.PrimaryKeyRelatedField(
        queryset=Appointment._meta.get_field("specialty").related_model.objects.all()
    )
    slot = serializers.PrimaryKeyRelatedField(queryset=AppointmentSlot.objects.all())
    notes = serializers.CharField(required=False, allow_blank=True, default="")

    def create(self, validated_data):
        from apps.users.services import acting_staff_for_user

        staff = None
        request = self.context.get("request")
        if request is not None:
            staff = acting_staff_for_user(request.user)
        return book_appointment(booked_by=staff, **validated_data)


class QueueTicketSerializer(serializers.ModelSerializer):
    patient_name = serializers.CharField(source="patient.legal_name", read_only=True)
    display_identifier = serializers.CharField(source="patient.display_identifier", read_only=True)

    class Meta:
        model = QueueTicket
        fields = [
            "id", "appointment", "patient", "patient_name", "display_identifier",
            "facility", "department", "ticket_number", "status",
            "issued_at", "called_at", "completed_at", "created_at", "updated_at",
        ]
        read_only_fields = [
            "id", "ticket_number", "status", "issued_at", "called_at",
            "completed_at", "created_at", "updated_at",
        ]
