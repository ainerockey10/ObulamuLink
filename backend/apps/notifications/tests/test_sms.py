"""SMS retry and dry-run behaviour (no real gateway calls)."""
from unittest.mock import patch

from django.test import TestCase, override_settings

from apps.common.exceptions import GatewayError
from apps.notifications.models import SMSMessage
from apps.notifications.services import send_sms


class FakeGateway:
    """Fails ``fail_times`` attempts, then succeeds."""

    def __init__(self, fail_times=0):
        self.fail_times = fail_times
        self.calls = 0

    def send_sms(self, to, message):
        self.calls += 1
        if self.calls <= self.fail_times:
            raise GatewayError("temporary outage")
        return {"status": "Sent", "message_id": "abc-123"}


class SMSTests(TestCase):
    @override_settings(SMS_BASE_BACKOFF_SECONDS=0)
    def test_retries_then_succeeds_and_records_attempts(self):
        gateway = FakeGateway(fail_times=2)
        sms = send_sms("+256700000001", "Hello", gateway=gateway)
        self.assertEqual("Sent", sms.status)
        self.assertEqual(2, sms.retry_count)
        self.assertEqual(3, gateway.calls)
        self.assertEqual("abc-123", sms.gateway_message_id)
        self.assertEqual(1, SMSMessage.objects.count())

    @override_settings(SMS_MAX_RETRIES=2, SMS_BASE_BACKOFF_SECONDS=0)
    def test_marks_failed_after_bounded_retries(self):
        gateway = FakeGateway(fail_times=99)
        sms = send_sms("+256700000002", "Hello", gateway=gateway)
        self.assertEqual("Failed", sms.status)
        self.assertEqual(3, gateway.calls)
        self.assertIn("temporary outage", sms.last_error)

    def test_dry_run_when_gateway_has_no_credentials(self):
        with patch(
            "apps.notifications.gateways.AfricaTalkingGateway.configured",
            new_callable=lambda: property(lambda self: False),
        ):
            from apps.notifications.gateways import AfricaTalkingGateway

            sms = send_sms(
                "+256700000003", "Hello", gateway=AfricaTalkingGateway()
            )
        self.assertEqual("Dry-Run", sms.status)
        self.assertEqual(0, sms.retry_count)
