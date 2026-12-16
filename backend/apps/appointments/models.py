"""Booking and queue records with a DB-level double-booking guard."""
from django.db import models

from apps.appointments.constants import (
    ACTIVE_APPOINTMENT_STATUSES,
    AppointmentStatus,
    QueueStatus,
    SMSStatus,
)
from apps.common.models import TimeStampedUUIDModel


class AppointmentSlot(TimeStampedUUIDModel):
    """A bookable interval derived from a clinician's duty roster."""

    facility = models.ForeignKey(
        "facilities.Facility", on_delete=models.CASCADE, related_name="slots"
    )
    specialty = models.ForeignKey(
        "facilities.Specialty", on_delete=models.PROTECT, related_name="slots"
    )
    clinician = models.ForeignKey(
        "users.Staff", on_delete=models.PROTECT, related_name="slots"
    )
    start = models.DateTimeField(db_index=True)
    end = models.DateTimeField()
    capacity = models.PositiveSmallIntegerField(default=1)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["start"]
        constraints = [
            models.CheckConstraint(
                check=models.Q(end__gt=models.F("start")),
                name="slot_end_after_start",
            )
        ]

    def __str__(self):
        return f"{self.clinician} {self.start:%Y-%m-%d %H:%M}"


class Appointment(TimeStampedUUIDModel):
    patient = models.ForeignKey(
        "patients.Patient", on_delete=models.PROTECT, related_name="appointments"
    )
    clinician = models.ForeignKey(
        "users.Staff", on_delete=models.PROTECT, related_name="appointments"
    )
    specialty = models.ForeignKey(
        "facilities.Specialty", on_delete=models.PROTECT, related_name="appointments"
    )
    slot = models.ForeignKey(
        AppointmentSlot, on_delete=models.PROTECT, related_name="appointments"
    )
    status = models.CharField(
        max_length=20, choices=AppointmentStatus.choices,
        default=AppointmentStatus.BOOKED, db_index=True,
    )
    sms_status = models.CharField(
        max_length=20, choices=SMSStatus.choices, default=SMSStatus.PENDING
    )
    booked_by = models.ForeignKey(
        "users.Staff", on_delete=models.SET_NULL, null=True, blank=True,
        related_name="bookings_made",
    )
    notes = models.TextField(blank=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            # DB-level guarantee: an active appointment cannot be duplicated
            # for the same clinician/slot, even under concurrent requests.
            models.UniqueConstraint(
                fields=["clinician", "slot"],
                condition=models.Q(status__in=ACTIVE_APPOINTMENT_STATUSES),
                name="unique_active_appointment_per_clinician_slot",
            )
        ]

    def __str__(self):
        return f"Appointment({self.patient_id}, {self.slot_id}, {self.status})"


class QueueTicket(TimeStampedUUIDModel):
    appointment = models.ForeignKey(
        Appointment, on_delete=models.SET_NULL, null=True, blank=True,
        related_name="tickets",
    )
    patient = models.ForeignKey(
        "patients.Patient", on_delete=models.PROTECT, related_name="queue_tickets"
    )
    facility = models.ForeignKey(
        "facilities.Facility", on_delete=models.CASCADE, related_name="queue_tickets"
    )
    department = models.ForeignKey(
        "facilities.Department", on_delete=models.SET_NULL, null=True, blank=True,
        related_name="queue_tickets",
    )
    ticket_number = models.CharField(max_length=48, unique=True)
    status = models.CharField(
        max_length=24, choices=QueueStatus.choices,
        default=QueueStatus.WAITING, db_index=True,
    )
    issued_at = models.DateTimeField(auto_now_add=True)
    called_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["issued_at"]

    def __str__(self):
        return self.ticket_number
