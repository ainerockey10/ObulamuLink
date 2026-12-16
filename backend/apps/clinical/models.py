"""Structured, timestamped clinical records with signature metadata."""
from django.db import models
from django.utils import timezone

from apps.clinical.constants import (
    EncounterStatus,
    LabOrderStatus,
    NoteStatus,
    TriageCategory,
)
from apps.common.models import TimeStampedUUIDModel


class Encounter(TimeStampedUUIDModel):
    patient = models.ForeignKey(
        "patients.Patient", on_delete=models.PROTECT, related_name="encounters"
    )
    clinician = models.ForeignKey(
        "users.Staff", on_delete=models.SET_NULL, null=True, blank=True,
        related_name="encounters",
    )
    appointment = models.ForeignKey(
        "appointments.Appointment", on_delete=models.SET_NULL, null=True, blank=True,
        related_name="encounters",
    )
    facility = models.ForeignKey(
        "facilities.Facility", on_delete=models.PROTECT, related_name="encounters"
    )
    check_in_at = models.DateTimeField(default=timezone.now)
    symptoms = models.TextField(blank=True)
    triage_category = models.CharField(
        max_length=16, choices=TriageCategory.choices,
        default=TriageCategory.ROUTINE,
    )
    triage_score = models.PositiveSmallIntegerField(null=True, blank=True)
    triage_suggested_category = models.CharField(
        max_length=16, choices=TriageCategory.choices, blank=True
    )
    triage_confirmed_by = models.ForeignKey(
        "users.Staff", on_delete=models.SET_NULL, null=True, blank=True,
        related_name="triages_confirmed",
    )
    triage_override_reason = models.TextField(blank=True)
    diagnosis = models.TextField(blank=True)
    status = models.CharField(
        max_length=24, choices=EncounterStatus.choices,
        default=EncounterStatus.TRIAGE, db_index=True,
    )

    class Meta:
        ordering = ["-check_in_at"]

    def __str__(self):
        return f"Encounter({self.patient_id}, {self.check_in_at:%Y-%m-%d}, {self.status})"


class VitalSigns(TimeStampedUUIDModel):
    """Nurse-recorded observations. Units are explicit in field names."""

    encounter = models.ForeignKey(
        Encounter, on_delete=models.CASCADE, related_name="vitals"
    )
    temperature_c = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    bp_systolic_mmhg = models.PositiveSmallIntegerField(null=True, blank=True)
    bp_diastolic_mmhg = models.PositiveSmallIntegerField(null=True, blank=True)
    pulse_bpm = models.PositiveSmallIntegerField(null=True, blank=True)
    spo2_percent = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    weight_kg = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    recorded_at = models.DateTimeField(auto_now_add=True)
    recorded_by = models.ForeignKey(
        "users.Staff", on_delete=models.SET_NULL, null=True, blank=True,
        related_name="vitals_recorded",
    )

    def __str__(self):
        return f"Vitals({self.encounter_id}, {self.recorded_at:%Y-%m-%d %H:%M})"


class SOAPNote(TimeStampedUUIDModel):
    """Structured note. Signed versions are preserved; corrections create a
    new version rather than mutating history."""

    encounter = models.ForeignKey(
        Encounter, on_delete=models.CASCADE, related_name="soap_notes"
    )
    subjective = models.TextField(blank=True)
    objective = models.TextField(blank=True)
    assessment = models.TextField(blank=True)
    plan = models.TextField(blank=True)
    diagnosis = models.TextField(blank=True)
    status = models.CharField(
        max_length=16, choices=NoteStatus.choices, default=NoteStatus.DRAFT
    )
    version = models.PositiveIntegerField(default=1)
    parent = models.ForeignKey(
        "self", on_delete=models.SET_NULL, null=True, blank=True,
        related_name="revisions",
    )
    signed_by = models.ForeignKey(
        "users.Staff", on_delete=models.SET_NULL, null=True, blank=True,
        related_name="notes_signed",
    )
    signed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-version", "-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["encounter", "version"], name="unique_note_version_per_encounter"
            )
        ]

    def __str__(self):
        return f"SOAPNote({self.encounter_id} v{self.version} {self.status})"


class LabOrder(TimeStampedUUIDModel):
    encounter = models.ForeignKey(
        Encounter, on_delete=models.CASCADE, related_name="lab_orders"
    )
    requesting_clinician = models.ForeignKey(
        "users.Staff", on_delete=models.SET_NULL, null=True, blank=True,
        related_name="lab_orders",
    )
    test_code = models.CharField(max_length=64)
    specimen_time = models.DateTimeField(null=True, blank=True)
    status = models.CharField(
        max_length=24, choices=LabOrderStatus.choices,
        default=LabOrderStatus.ORDERED,
    )
    notes = models.TextField(blank=True)

    def __str__(self):
        return f"LabOrder({self.test_code}, {self.status})"


class LabResult(TimeStampedUUIDModel):
    lab_order = models.ForeignKey(
        LabOrder, on_delete=models.CASCADE, related_name="results"
    )
    lab_staff = models.ForeignKey(
        "users.Staff", on_delete=models.SET_NULL, null=True, blank=True,
        related_name="results_recorded",
    )
    result = models.TextField()
    reference_range = models.CharField(max_length=120, blank=True)
    verification_time = models.DateTimeField(null=True, blank=True)
    verified = models.BooleanField(default=False)

    def __str__(self):
        return f"LabResult({self.lab_order_id}, verified={self.verified})"
