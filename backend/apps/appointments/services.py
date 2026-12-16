"""Transactional booking and queue services.

All multi-step state changes run in ``transaction.atomic`` and lock the rows
they contend on. The frontend is never trusted to prevent double booking.
"""
from django.db import transaction
from django.utils import timezone

from apps.appointments.constants import (
    ACTIVE_APPOINTMENT_STATUSES,
    AppointmentStatus,
    QueueStatus,
)
from apps.appointments.models import Appointment, AppointmentSlot, QueueTicket
from apps.common.exceptions import DomainError, DoubleBookingError


@transaction.atomic
def book_appointment(*, patient, clinician, specialty, slot, booked_by=None, notes=""):
    """Reserve a slot atomically.

    The slot row is locked with ``select_for_update`` and the number of active
    appointments is re-checked inside the transaction, so two simultaneous
    requests cannot both win the last place. A partial DB unique constraint is
    the second line of defence.
    """
    locked_slot = AppointmentSlot.objects.select_for_update().get(pk=slot.pk)
    if not locked_slot.is_active:
        raise DomainError("This appointment slot is no longer active.")
    if locked_slot.clinician_id != clinician.pk:
        raise DomainError("The selected slot does not belong to this clinician.")
    if locked_slot.specialty_id != specialty.pk:
        raise DomainError("The selected slot does not match the specialty.")

    active_count = Appointment.objects.filter(
        clinician=clinician,
        slot=locked_slot,
        status__in=ACTIVE_APPOINTMENT_STATUSES,
    ).count()
    if active_count >= locked_slot.capacity:
        raise DoubleBookingError("This clinician/slot is fully booked.")

    return Appointment.objects.create(
        patient=patient,
        clinician=clinician,
        specialty=specialty,
        slot=locked_slot,
        booked_by=booked_by,
        notes=notes,
    )


@transaction.atomic
def check_in_appointment(appointment, *, staff=None, department=None):
    """Mark arrival and create the consultation queue ticket together."""
    appointment = Appointment.objects.select_for_update().get(pk=appointment.pk)
    if appointment.status in {
        AppointmentStatus.CANCELLED,
        AppointmentStatus.NO_SHOW,
        AppointmentStatus.COMPLETED,
    }:
        raise DomainError(f"Cannot check in a {appointment.status} appointment.")
    appointment.status = AppointmentStatus.CHECKED_IN
    appointment.save(update_fields=["status", "updated_at"])
    ticket = issue_queue_ticket(
        appointment=appointment, staff=staff, department=department
    )
    return appointment, ticket


@transaction.atomic
def issue_queue_ticket(
    *, appointment=None, patient=None, facility=None, staff=None, department=None
):
    """Allocate a human-readable, unique-per-day queue token.

    Patient/facility are derived from the appointment when omitted (the normal
    check-in path), but can be supplied directly for a walk-in registration.
    """
    if appointment is not None:
        patient = patient or appointment.patient
        facility = facility or appointment.slot.facility
    if patient is None or facility is None:
        raise DomainError("A patient and facility are required for a queue ticket.")
    today = timezone.localdate()
    prefix = f"{facility.code}-{today:%Y%m%d}"
    count = QueueTicket.objects.filter(
        facility=facility, issued_at__date=today
    ).count()
    for attempt in range(count + 1, count + 100):
        number = f"{prefix}-{attempt:03d}"
        if not QueueTicket.objects.filter(ticket_number=number).exists():
            return QueueTicket.objects.create(
                appointment=appointment,
                patient=patient,
                facility=facility,
                department=department,
                ticket_number=number,
            )
    raise DomainError("Unable to allocate a queue token.")


@transaction.atomic
def call_next_ticket(*, facility, staff=None):
    """Call the oldest waiting patient into consultation."""
    ticket = (
        QueueTicket.objects.select_for_update()
        .filter(facility=facility, status=QueueStatus.WAITING)
        .order_by("issued_at")
        .first()
    )
    if ticket is None:
        return None
    ticket.status = QueueStatus.IN_CONSULTATION
    ticket.called_at = timezone.now()
    ticket.save(update_fields=["status", "called_at", "updated_at"])
    return ticket


@transaction.atomic
def complete_ticket(ticket):
    ticket.status = QueueStatus.COMPLETED
    ticket.completed_at = timezone.now()
    ticket.save(update_fields=["status", "completed_at", "updated_at"])
    return ticket


@transaction.atomic
def cancel_appointment(appointment, *, staff=None):
    appointment.status = AppointmentStatus.CANCELLED
    appointment.save(update_fields=["status", "updated_at"])
    QueueTicket.objects.filter(appointment=appointment, status=QueueStatus.WAITING).update(
        status=QueueStatus.CANCELLED, updated_at=timezone.now()
    )
    return appointment
