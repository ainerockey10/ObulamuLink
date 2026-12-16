"""SMS persistence, bounded retry and business-event helpers."""
import time

from django.conf import settings
from django.utils import timezone

from apps.appointments.constants import SMSStatus
from apps.notifications.gateways import AfricaTalkingGateway
from apps.notifications.models import SMSMessage


def send_sms(recipient, message, *, target_entity="", target_record_uuid=None, gateway=None):
    """Persist and send one SMS with bounded exponential-backoff retries.

    Failures are recorded on the SMSMessage row. A failed message never blocks
    the clinical workflow — callers may enqueue it for later delivery.
    """
    if not recipient:
        return None
    gateway = gateway or AfricaTalkingGateway()
    sms = SMSMessage.objects.create(
        recipient=recipient,
        message=message,
        status="Pending",
        target_entity=target_entity,
        target_record_uuid=target_record_uuid,
    )

    max_retries = int(getattr(settings, "SMS_MAX_RETRIES", 3))
    backoff = float(getattr(settings, "SMS_BASE_BACKOFF_SECONDS", 1.0))
    for attempt in range(max_retries + 1):
        try:
            result = gateway.send_sms(sms.recipient, sms.message)
            raw_status = result.get("status", "Sent")
            sms.status = "Dry-Run" if raw_status == "Dry-Run" else "Sent"
            sms.gateway_message_id = result.get("message_id", "") or ""
            sms.retry_count = attempt
            sms.sent_at = timezone.now()
            sms.save(
                update_fields=[
                    "status", "gateway_message_id", "retry_count", "sent_at",
                    "updated_at",
                ]
            )
            return sms
        except Exception as exc:  # gateway exceptions and transport errors
            sms.retry_count = attempt + 1
            sms.last_error = str(exc)
            if attempt >= max_retries:
                sms.status = "Failed"
                sms.save(
                    update_fields=["status", "retry_count", "last_error", "updated_at"]
                )
                return sms
            time.sleep(backoff * (2 ** attempt))


def send_appointment_reminder(appointment, *, gateway=None):
    """Send a booking/check-in reminder and mirror status onto the appointment."""
    patient = appointment.patient
    if not patient.phone:
        appointment.sms_status = SMSStatus.NOT_REQUIRED
        appointment.save(update_fields=["sms_status", "updated_at"])
        return None

    message = (
        f"ObulamuLink: You have an appointment at {appointment.slot.facility.name} "
        f"on {appointment.slot.start:%d %b %Y %H:%M}. Please bring your ID or "
        f"temporary card. Token info will be shown at reception."
    )
    sms = send_sms(
        patient.phone,
        message,
        target_entity="appointments.Appointment",
        target_record_uuid=appointment.pk,
        gateway=gateway,
    )
    appointment.sms_status = (
        SMSStatus.SENT if sms and sms.status in {"Sent", "Delivered", "Dry-Run"}
        else SMSStatus.FAILED
    )
    appointment.save(update_fields=["sms_status", "updated_at"])
    return sms
