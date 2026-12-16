"""Outbound SMS records with delivery status and retry metadata."""
from django.db import models

from apps.common.models import TimeStampedUUIDModel


class SMSStatus(models.TextChoices):
    PENDING = "Pending", "Pending"
    SENT = "Sent", "Sent"
    DELIVERED = "Delivered", "Delivered"
    FAILED = "Failed", "Failed"
    DRY_RUN = "Dry-Run", "Dry-Run"


class SMSMessage(TimeStampedUUIDModel):
    recipient = models.CharField(max_length=20, db_index=True)
    message = models.TextField()
    status = models.CharField(
        max_length=16, choices=SMSStatus.choices, default=SMSStatus.PENDING
    )
    gateway_message_id = models.CharField(max_length=120, blank=True)
    retry_count = models.PositiveSmallIntegerField(default=0)
    last_error = models.TextField(blank=True)
    sent_at = models.DateTimeField(null=True, blank=True)

    # Optional linkage to the business event that triggered the message.
    target_entity = models.CharField(max_length=120, blank=True)
    target_record_uuid = models.UUIDField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"SMS({self.recipient}, {self.status})"
