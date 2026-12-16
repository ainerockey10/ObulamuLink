"""Shared abstract base model.

Every persistent entity uses a UUID primary key and consistent created/updated
timestamps, as required by the engineering rules.
"""
import uuid

from django.db import models


class TimeStampedUUIDModel(models.Model):
    """Abstract base: UUID PK + created_at/updated_at on every domain model."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True
        ordering = ["-created_at"]
