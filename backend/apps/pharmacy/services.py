"""Listing staleness, prescription handoff and dispensing transactions."""
from datetime import timedelta

from django.conf import settings
from django.db import transaction
from django.db.models import F
from django.utils import timezone

from apps.common.exceptions import DispensingError
from apps.pharmacy.constants import DispensingStatus
from apps.pharmacy.models import (
    Dispensation,
    InventoryBatch,
    MedicineListing,
    Prescription,
)


def stale_threshold(as_of=None):
    days = int(getattr(settings, "STALE_LISTING_DAYS", 7))
    return (as_of or timezone.now()) - timedelta(days=days)


def refresh_stale_flags(as_of=None):
    """Auto-hide listings not updated within the configured window (7 days).

    A listing refreshed by a pharmacist automatically becomes current again.
    Returns the number of newly-stale and newly-fresh listings.
    """
    threshold = stale_threshold(as_of)
    newly_stale = MedicineListing.objects.filter(
        updated_at__lt=threshold, is_stale=False
    ).update(is_stale=True)
    newly_fresh = MedicineListing.objects.filter(
        updated_at__gte=threshold, is_stale=True
    ).update(is_stale=False)
    return {"newly_stale": newly_stale, "newly_fresh": newly_fresh}


@transaction.atomic
def create_prescription(
    *,
    encounter,
    nda_generic_code,
    strength,
    form,
    dose,
    frequency,
    duration_days,
    prescriber=None,
    brand="",
    safety_override=False,
    safety_override_reason="",
    target_pharmacy=None,
    notes="",
):
    """Create an e-prescription; safety overrides must be explained.

    Automated safety checks are advisory only. A qualified prescriber remains
    responsible; overriding a warning always requires a recorded reason.
    """
    if safety_override and not safety_override_reason.strip():
        raise DispensingError("A safety override requires a documented reason.")
    return Prescription.objects.create(
        encounter=encounter,
        prescriber=prescriber,
        nda_generic_code=nda_generic_code,
        brand=brand,
        strength=strength,
        form=form,
        dose=dose,
        frequency=frequency,
        duration_days=duration_days,
        safety_override=safety_override,
        safety_override_reason=safety_override_reason,
        target_pharmacy=target_pharmacy,
        notes=notes,
    )


def current_listings(pharmacy=None, medicine=None):
    """Only non-stale listings should be exposed to patients."""
    qs = MedicineListing.objects.filter(is_stale=False).select_related(
        "pharmacy", "medicine"
    )
    if pharmacy is not None:
        qs = qs.filter(pharmacy=pharmacy)
    if medicine is not None:
        qs = qs.filter(medicine=medicine)
    return qs


@transaction.atomic
def send_prescription_to_pharmacy(prescription, pharmacy, staff=None):
    """Route an electronic prescription to the patient-selected pharmacy."""
    locked = Prescription.objects.select_for_update().get(pk=prescription.pk)
    if locked.dispensing_status in {
        DispensingStatus.DISPENSED, DispensingStatus.CANCELLED
    }:
        raise DispensingError("This prescription can no longer be routed.")
    locked.target_pharmacy = pharmacy
    locked.save(update_fields=["target_pharmacy", "updated_at"])
    return locked


@transaction.atomic
def dispense_prescription(*, prescription, pharmacy, items, staff=None, notes="", partial=False):
    """Dispense one or more inventory batches atomically.

    ``items`` is a list of ``{"batch_id": <uuid>, "quantity": <int>}``.
    Batch rows are locked and decremented with an F() expression so two
    pharmacists cannot oversell the same stock.
    """
    locked = Prescription.objects.select_for_update().get(pk=prescription.pk)
    if locked.dispensing_status in {
        DispensingStatus.DISPENSED, DispensingStatus.CANCELLED
    }:
        raise DispensingError("This prescription is not dispensable.")

    if not items:
        raise DispensingError("At least one dispensed item is required.")

    normalised = []
    for item in items:
        try:
            batch_id = item["batch_id"]
            quantity = int(item["quantity"])
        except (KeyError, TypeError, ValueError) as exc:
            raise DispensingError("Malformed dispensing item.") from exc
        if quantity <= 0:
            raise DispensingError("Dispensed quantity must be positive.")
        batch = InventoryBatch.objects.select_for_update().get(pk=batch_id)
        if batch.pharmacy_id != pharmacy.pk:
            raise DispensingError("Batch does not belong to this pharmacy.")
        if batch.quantity < quantity:
            raise DispensingError(f"Insufficient stock in batch {batch.batch_number}.")
        normalised.append((batch, quantity))

    for batch, quantity in normalised:
        InventoryBatch.objects.filter(pk=batch.pk).update(
            quantity=F("quantity") - quantity
        )

    dispensation = Dispensation.objects.create(
        prescription=locked,
        pharmacy=pharmacy,
        dispensed_by=staff,
        items=[
            {
                "batch_id": str(batch.id),
                "medicine_id": str(batch.medicine_id),
                "batch_number": batch.batch_number,
                "quantity": quantity,
            }
            for batch, quantity in normalised
        ],
        notes=notes,
    )

    # An explicitly partial dispense remains open for a follow-up dispensation.
    locked.dispensing_status = (
        DispensingStatus.PARTIAL if partial else DispensingStatus.DISPENSED
    )
    locked.save(update_fields=["dispensing_status", "updated_at"])
    return dispensation
