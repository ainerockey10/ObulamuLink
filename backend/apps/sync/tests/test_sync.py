"""Idempotent push and conflict policy for the edge outbox."""
from types import SimpleNamespace

from django.test import TestCase

from apps.sync.constants import ConflictPolicy, EventType, SyncStatus
from apps.sync.models import SyncEvent
from apps.sync.services import detect_conflict, push_pending_events, record_event


class FakeClient:
    def __init__(self, fail_ids=()):
        self.seen = []
        self.fail_ids = set(fail_ids)

    def push(self, event):
        if event.pk in self.fail_ids:
            raise RuntimeError("network down")
        self.seen.append((event.pk, event.entity))


class SyncTests(TestCase):
    def test_push_is_idempotent_by_event_uuid(self):
        event = record_event(
            event_type=EventType.CREATE,
            entity="patients.Patient",
            payload={"legal_name": "Test"},
        )
        client = FakeClient()
        result = push_pending_events(client)
        self.assertEqual([event.pk], result["pushed"])
        event.refresh_from_db()
        self.assertEqual(SyncStatus.SYNCED, event.status)
        self.assertIsNotNone(event.synced_at)

        # Re-running does not re-push an already-synced event.
        result = push_pending_events(client)
        self.assertEqual([], result["pushed"])
        self.assertEqual(1, len(client.seen))

    def test_failed_event_is_retained_for_retry(self):
        event = record_event(
            event_type=EventType.UPDATE, entity="clinical.Encounter", payload={}
        )
        result = push_pending_events(FakeClient(fail_ids={event.pk}))
        self.assertEqual([event.pk], result["failed"])
        event.refresh_from_db()
        self.assertEqual(SyncStatus.FAILED, event.status)
        self.assertEqual(1, event.attempts)
        self.assertIn("network down", event.last_error)

    def test_signed_clinical_records_require_manual_conflict_review(self):
        local = SyncEvent(entity="clinical.SOAPNote", version=1, payload={"a": 1})
        remote = SyncEvent(entity="clinical.SOAPNote", version=9, payload={"a": 2})
        self.assertEqual(ConflictPolicy.MANUAL, detect_conflict(local, remote))

    def test_demographics_use_version_based_conflict_policy(self):
        local = SyncEvent(entity="patients.Patient", version=1, payload={"name": "A"})
        older = SimpleNamespace(entity="patients.Patient", version=1, payload={"name": "B"})
        newer = SimpleNamespace(entity="patients.Patient", version=5, payload={"name": "B"})
        self.assertEqual(ConflictPolicy.MANUAL, detect_conflict(local, older))
        self.assertEqual(ConflictPolicy.SERVER_WINS, detect_conflict(local, newer))
