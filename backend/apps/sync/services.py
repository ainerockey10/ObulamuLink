"""Idempotent, conflict-aware edge sync — PHASE 1, OUTAGE TESTS REQUIRED.

IMPORTANT: Do not claim offline capability until the full outage test passes:
power loss, interrupted sync, server restart, backup restore and paper fallback.
The code below is a safe outbox scaffold, not proof of offline operation.
"""
import logging

from django.db import transaction
from django.utils import timezone

from apps.sync.constants import ConflictPolicy, EventType, SyncStatus
from apps.sync.models import SyncEvent

logger = logging.getLogger(__name__)


@transaction.atomic
def record_event(
    *,
    event_type,
    entity,
    payload,
    record_uuid=None,
    source_facility=None,
    version=1,
):
    """Append an event to the durable local outbox."""
    return SyncEvent.objects.create(
        event_type=event_type,
        entity=entity,
        payload=payload,
        record_uuid=record_uuid,
        source_facility=source_facility,
        version=version,
        status=SyncStatus.PENDING,
    )


@transaction.atomic
def push_pending_events(client, limit=100):
    """Push queued events using the event UUID as an idempotency key.

    ``client.push(event)`` must be safe to repeat; a re-delivered event with the
    same UUID is acknowledged rather than applied twice. Failures are recorded
    and retried later without ever dropping the event.
    """
    pushed = []
    failed = []
    events = SyncEvent.objects.filter(
        status__in=[SyncStatus.PENDING, SyncStatus.FAILED]
    ).order_by("created_at")[:limit]
    for event in events:
        try:
            client.push(event)
        except Exception as exc:  # network or remote error — safe to retry
            with transaction.atomic():
                event = SyncEvent.objects.select_for_update().get(pk=event.pk)
                event.attempts += 1
                event.last_error = str(exc)
                event.status = SyncStatus.FAILED
                event.save(
                    update_fields=["attempts", "last_error", "status", "updated_at"]
                )
            failed.append(event.pk)
            logger.warning("Sync event %s failed: %s", event.pk, exc)
            continue
        with transaction.atomic():
            event = SyncEvent.objects.select_for_update().get(pk=event.pk)
            event.status = SyncStatus.SYNCED
            event.synced_at = timezone.now()
            event.save(update_fields=["status", "synced_at", "updated_at"])
        pushed.append(event.pk)
    return {"pushed": pushed, "failed": failed}


def pull_events(since=None, limit=100):
    """Stub: pull remote events newer than ``since``.

    Implemented during the edge rollout together with outage tests. Returning
    an empty list here is safe — no clinical data is silently overwritten.
    """
    return []


def detect_conflict(local_event, remote_event):
    """Decide how to resolve a local/remote divergence.

    Policy:
      * Signed/clinical records (notes, prescriptions, dispensing) are never
        overwritten by an older remote copy — they require manual review.
      * Otherwise the higher version wins; equal versions with different
        payloads are flagged for manual review.
    """
    protected = ("soapnote", "prescription", "dispensation", "encounter")
    entity = (remote_event.entity or "").lower()
    if any(token in entity for token in protected):
        return ConflictPolicy.MANUAL
    remote_version = int(getattr(remote_event, "version", 0) or 0)
    local_version = int(getattr(local_event, "version", 0) or 0)
    if remote_version > local_version:
        return ConflictPolicy.SERVER_WINS
    if remote_version == local_version and remote_event.payload != local_event.payload:
        return ConflictPolicy.MANUAL
    return ConflictPolicy.LOCAL_WINS
