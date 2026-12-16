"""Patient identity and granular consent records."""
from django.db import models
from django.utils import timezone

from apps.common.models import TimeStampedUUIDModel
from apps.patients.constants import NINStatus, Sex, SharingScope
from apps.patients.fields import EncryptedCharField


class Patient(TimeStampedUUIDModel):
    """Stable internal UUID is the primary identifier. NIN is optional,
    encrypted, and never used as the sole key."""

    registered_facility = models.ForeignKey(
        "facilities.Facility",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="patients",
    )
    nin = EncryptedCharField(null=True, blank=True)
    # HMAC-SHA256 of the normalised NIN for deterministic duplicate detection.
    nin_hash = models.CharField(max_length=64, null=True, blank=True, db_index=True)
    nin_status = models.CharField(
        max_length=20, choices=NINStatus.choices, default=NINStatus.UNVERIFIED,
        db_index=True,
    )
    temporary_id = models.CharField(max_length=48, unique=True, null=True, blank=True)

    legal_name = models.CharField(max_length=200)
    dob = models.DateField(null=True, blank=True)
    sex = models.CharField(max_length=16, choices=Sex.choices, default=Sex.UNKNOWN)
    phone = models.CharField(max_length=20, blank=True, db_index=True)
    address = models.TextField(blank=True)
    allergies = models.TextField(blank=True)
    next_of_kin = models.TextField(blank=True)

    # Set when two records are merged; the patient UUID itself is never reused.
    merged_into = models.ForeignKey(
        "self", on_delete=models.SET_NULL, null=True, blank=True,
        related_name="merged_from",
    )
    active = models.BooleanField(default=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["legal_name", "dob"]),
        ]

    def __str__(self):
        return f"{self.legal_name} [{self.temporary_id or self.nin_status}]"

    @property
    def display_identifier(self):
        """Safe identifier for queues/displays — never exposes raw NIN."""
        return self.temporary_id or f"PID-{str(self.pk)[:8].upper()}"


class Consent(TimeStampedUUIDModel):
    """Granular, revocable sharing consent — not a simple yes/no flag."""

    patient = models.ForeignKey(
        Patient, on_delete=models.CASCADE, related_name="consents"
    )
    sharing_scope = models.CharField(max_length=32, choices=SharingScope.choices)
    authorised_facilities = models.ManyToManyField(
        "facilities.Facility", related_name="consents", blank=True
    )
    captured_at = models.DateTimeField(default=timezone.now)
    captured_by = models.ForeignKey(
        "users.Staff", on_delete=models.SET_NULL, null=True, blank=True,
        related_name="consents_captured",
    )
    signature_indicator = models.BooleanField(
        default=False, help_text="Patient signature or biometric confirmation captured."
    )
    revocation_at = models.DateTimeField(null=True, blank=True)
    notes = models.TextField(blank=True)

    class Meta:
        ordering = ["-captured_at"]

    @property
    def is_active(self):
        return self.revocation_at is None

    def __str__(self):
        return f"Consent({self.patient_id}, {self.sharing_scope}, active={self.is_active})"
