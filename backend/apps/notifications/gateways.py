"""Africa's Talking SMS gateway adapter.

The adapter performs no retry of its own; retry policy lives in
``notifications.services.send_sms`` so it can be tested and bounded. When
credentials are absent it runs in a dry-run mode that never calls the network
— useful for local development and outage drills.
"""
import requests
from django.conf import settings

from apps.common.exceptions import GatewayError


class AfricaTalkingGateway:
    def __init__(self, username=None, api_key=None, sender_id=None, base_url=None):
        self.username = username if username is not None else getattr(
            settings, "AFRICASTALKING_USERNAME", ""
        )
        self.api_key = api_key if api_key is not None else getattr(
            settings, "AFRICASTALKING_API_KEY", ""
        )
        self.sender_id = sender_id or getattr(
            settings, "AFRICASTALKING_SENDER_ID", "OBULAMU"
        )
        self.base_url = base_url or getattr(
            settings,
            "AFRICASTALKING_BASE_URL",
            "https://api.africastalking.com/version1/messaging",
        )

    @property
    def configured(self):
        return bool(self.username and self.api_key)

    def send_sms(self, to, message):
        """Return a normalised result dict or raise GatewayError."""
        if not self.configured:
            return {"status": "Dry-Run", "message_id": ""}

        try:
            response = requests.post(
                self.base_url,
                data={
                    "username": self.username,
                    "to": to,
                    "message": message,
                    "from": self.sender_id,
                },
                headers={
                    "Accept": "application/json",
                    "apikey": self.api_key,
                },
                timeout=10,
            )
            response.raise_for_status()
            payload = response.json()
        except (requests.RequestException, ValueError) as exc:
            raise GatewayError(f"Africa's Talking request failed: {exc}") from exc

        recipients = (
            payload.get("SMSMessageData", {}).get("Recipients", []) or []
        )
        if not recipients:
            raise GatewayError("Gateway returned no recipient status.")
        first = recipients[0]
        if first.get("status") not in {"Success", "Sent"}:
            raise GatewayError(f"Gateway rejected message: {first.get('status')}")
        return {
            "status": first.get("status", "Sent"),
            "message_id": first.get("messageId", ""),
        }
