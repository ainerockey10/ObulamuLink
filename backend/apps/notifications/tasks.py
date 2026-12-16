"""Celery tasks for non-blocking SMS delivery.

The clinical request completes even if Redis/Celery is unavailable: callers
can persist the SMSMessage synchronously and let a later worker retry.
"""
from celery import shared_task

from apps.notifications.services import send_sms
from apps.common.exceptions import GatewayError


@shared_task(
    bind=True,
    autoretry_for=(GatewayError,),
    retry_backoff=True,
    retry_jitter=True,
    max_retries=5,
    name="notifications.send_sms",
)
def send_sms_task(self, recipient, message, target_entity="", target_record_uuid=None):
    return send_sms(
        recipient,
        message,
        target_entity=target_entity,
        target_record_uuid=target_record_uuid,
    )
