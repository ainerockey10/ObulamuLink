from rest_framework import serializers

from apps.notifications.models import SMSMessage


class SMSMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = SMSMessage
        fields = [
            "id", "recipient", "message", "status", "gateway_message_id",
            "retry_count", "last_error", "sent_at", "target_entity",
            "target_record_uuid", "created_at", "updated_at",
        ]
        read_only_fields = fields


class SMSSendSerializer(serializers.Serializer):
    recipient = serializers.CharField(max_length=20)
    message = serializers.CharField()
