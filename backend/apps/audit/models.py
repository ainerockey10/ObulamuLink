"""Append-only audit records.

There is no ordinary application path to update or delete an AuditLog row:
instance save/delete and queryset update/delete all raise ImmutableRecordError.
Corrections are written as new events, never by rewriting history.
"""
from django.db import models
from django.utils import timezone

from apps.audit.constants import AuditOperation
from apps.common.exceptions import ImmutableRecordError
from apps.common.models import TimeStampedUUIDModel


class ImmutableQuerySet(models.QuerySet):
    def update(self, **kwargs):
        raise ImmutableRecordError("Audit records cannot be updated.")

    def delete(self):
        raise ImmutableRecordError("Audit records cannot be deleted.")


class AuditLogManager(models.Manager.from_queryset(ImmutableQuerySet)):
    pass


class AuditLog(TimeStampedUUIDModel):
    timestamp = models.DateTimeField(auto_now_add=True, db_index=True)
    staff = models.ForeignKey(
        "users.Staff", on_delete=models.SET_NULL, null=True, blank=True,
        related_name="audit_events",
    )
    staff_user = models.ForeignKey(
        "users.User", on_delete=models.SET_NULL, null=True, blank=True,
        related_name="audit_events",
    )
    target_entity = models.CharField(max_length=120)
    target_record_uuid = models.UUIDField(null=True, blank=True, db_index=True)
    operation = models.CharField(
        max_length=24, choices=AuditOperation.choices, db_index=True
    )
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    device = models.CharField(max_length=200, blank=True)
    authorisation_context = models.TextField(
        blank=True, help_text="Roles and facility scope at the time of the action."
    )
    details = models.JSONField(default=dict, blank=True)

    objects = AuditLogManager()

    class Meta:
        ordering = ["-timestamp"]

    def __str__(self):
        return f"Audit({self.operation} {self.target_entity} {self.timestamp:%Y-%m-%d %H:%M})"

    def save(self, *args, **kwargs):
        if self.pk and AuditLog.objects.filter(pk=self.pk).exists():
            raise ImmutableRecordError("Audit records cannot be modified after creation.")
        return super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        raise ImmutableRecordError("Audit records cannot be deleted.")
