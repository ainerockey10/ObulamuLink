from rest_framework import serializers

from apps.sync.models import SyncEvent


class SyncEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = SyncEvent
        fields = [
            "id", "event_type", "entity", "record_uuid", "source_facility",
            "payload", "version", "status", "attempts", "last_error",
            "conflict_resolution", "synced_at", "created_at", "updated_at",
        ]
        read_only_fields = fields
