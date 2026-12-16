from rest_framework import serializers

from apps.audit.models import AuditLog


class AuditLogSerializer(serializers.ModelSerializer):
    staff_name = serializers.CharField(source="staff.user.full_name", read_only=True)

    class Meta:
        model = AuditLog
        fields = [
            "id", "timestamp", "staff", "staff_name", "staff_user",
            "target_entity", "target_record_uuid", "operation",
            "ip_address", "device", "authorisation_context", "details",
            "created_at",
        ]
        read_only_fields = fields
