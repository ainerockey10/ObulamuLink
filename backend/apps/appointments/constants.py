from django.db import models


class AppointmentStatus(models.TextChoices):
    BOOKED = "Booked", "Booked"
    CONFIRMED = "Confirmed", "Confirmed"
    CHECKED_IN = "Checked-In", "Checked-In"
    COMPLETED = "Completed", "Completed"
    CANCELLED = "Cancelled", "Cancelled"
    NO_SHOW = "No-Show", "No-Show"


class SMSStatus(models.TextChoices):
    PENDING = "Pending", "Pending"
    SENT = "Sent", "Sent"
    FAILED = "Failed", "Failed"
    NOT_REQUIRED = "Not-Required", "Not-Required"


class QueueStatus(models.TextChoices):
    WAITING = "Waiting", "Waiting"
    IN_CONSULTATION = "In-Consultation", "In consultation"
    COMPLETED = "Completed", "Completed"
    CANCELLED = "Cancelled", "Cancelled"


# Active appointments occupy a clinician's slot and therefore cause double
# booking if duplicated.
ACTIVE_APPOINTMENT_STATUSES = [
    AppointmentStatus.BOOKED,
    AppointmentStatus.CONFIRMED,
    AppointmentStatus.CHECKED_IN,
]
