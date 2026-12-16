"""Durable outbox for edge-to-central synchronisation."""
from django.db import models

from apps.common.models import TimeStampedUUIDModel
from apps.sync.constants import ConflictPolicy, EventType, SyncStatus


class SyncEvent(TimeStampedUUIDModel):
    event_type = models.CharField(max_length=16, choices=EventType.choices)
    entity = models.CharField(max_length=120)
    record_uuid = models.UUIDField(null=True, blank=True, db_index=True)
    source_facility = models.ForeignKey(
        "facilities.Facility", on_delete=models.SET_NULL, null=True, blank=True,
        related_name="sync_events",
    )
    payload = models.JSONField(default=dict)
    version = models.PositiveIntegerField(default=1)
    status = models.CharField(
        max_length=16, choices=SyncStatus.choices,
        default=SyncStatus.PENDING, db_index=True,
    )
    attempts = models.PositiveIntegerField(default=0)
    last_error = models.TextField(blank=True)
    conflict_resolution = models.CharField(
        max_length=24, choices=ConflictPolicy.choices, blank=True
    )
    synced_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["created_at"]

    def __str__(self):
        return f"SyncEvent({self.event_type} {self.entity} {self.status})"
