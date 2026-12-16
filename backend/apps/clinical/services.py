"""Clinical workflow rules: triage confirmation, vitals, note signing, labs.

A SOAP note is first saved as a Draft and only becomes clinical fact after an
explicit digital signature. Correcting a signed note creates a NEW version;
the signed original is never mutated.
"""
from django.db import transaction
from django.utils import timezone

from apps.clinical.constants import (
    NoteStatus,
    TriageCategory,
)
from apps.clinical.models import Encounter, LabOrder, LabResult, SOAPNote, VitalSigns
from apps.common.exceptions import ClinicalStateError


@transaction.atomic
def record_vitals(encounter, *, data, staff=None):
    """Persist one structured set of vital signs."""
    allowed = {
        "temperature_c", "bp_systolic_mmhg", "bp_diastolic_mmhg",
        "pulse_bpm", "spo2_percent", "weight_kg",
    }
    payload = {key: value for key, value in data.items() if key in allowed}
    if not payload:
        raise ClinicalStateError("At least one vital sign is required.")
    return VitalSigns.objects.create(encounter=encounter, recorded_by=staff, **payload)


@transaction.atomic
def confirm_triage(
    encounter, *, suggested_category, confirmed_category, staff, reason=""
):
    """Nurse confirms or overrides the urgency category.

    Overriding a suggestion — especially downgrading an Emergency — always
    requires a documented reason. A possible emergency is never silently
    downgraded.
    """
    if confirmed_category not in [value for value, _ in TriageCategory.choices]:
        raise ClinicalStateError("Unknown triage category.")
    if suggested_category and confirmed_category != suggested_category and not reason.strip():
        raise ClinicalStateError("Overriding the suggested urgency requires a reason.")
    encounter.triage_suggested_category = suggested_category or ""
    encounter.triage_category = confirmed_category
    encounter.triage_confirmed_by = staff
    encounter.triage_override_reason = reason or ""
    encounter.save(
        update_fields=[
            "triage_suggested_category", "triage_category", "triage_confirmed_by",
            "triage_override_reason", "updated_at",
        ]
    )
    return encounter


@transaction.atomic
def save_soap_draft(encounter, *, data, staff=None, note=None):
    """Create or update an unsigned draft note."""
    if note is not None and note.status == NoteStatus.SIGNED:
        raise ClinicalStateError("A signed note cannot be edited; create a correction.")
    fields = ("subjective", "objective", "assessment", "plan", "diagnosis")
    payload = {key: data.get(key, "") for key in fields}
    if note is None:
        next_version = SOAPNote.objects.filter(encounter=encounter).count() + 1
        note = SOAPNote(encounter=encounter, version=next_version, **payload)
    else:
        for key, value in payload.items():
            setattr(note, key, value)
    note.status = NoteStatus.DRAFT
    note.save()
    return note


@transaction.atomic
def sign_soap_note(note, *, staff):
    """Explicitly sign a draft. Requires an identifiable acting clinician."""
    locked = SOAPNote.objects.select_for_update().get(pk=note.pk)
    if locked.status == NoteStatus.SIGNED:
        raise ClinicalStateError("This note is already signed.")
    if not staff:
        raise ClinicalStateError("An identified clinician must sign the note.")
    if not any((locked.subjective, locked.objective, locked.assessment, locked.plan)):
        raise ClinicalStateError("An empty note cannot be signed.")
    locked.status = NoteStatus.SIGNED
    locked.signed_by = staff
    locked.signed_at = timezone.now()
    locked.save(update_fields=["status", "signed_by", "signed_at", "updated_at"])
    return locked


@transaction.atomic
def correct_signed_note(note, *, data, staff=None):
    """Create a new draft version that supersedes a signed note.

    The original signed row keeps its signature and timestamps. The correction
    must be separately reviewed and signed.
    """
    locked = SOAPNote.objects.select_for_update().get(pk=note.pk)
    if locked.status != NoteStatus.SIGNED:
        raise ClinicalStateError("Only signed notes can be corrected this way.")
    next_version = SOAPNote.objects.filter(encounter=locked.encounter).count() + 1
    fields = ("subjective", "objective", "assessment", "plan", "diagnosis")
    payload = {key: data.get(key, getattr(locked, key)) for key in fields}
    return SOAPNote.objects.create(
        encounter=locked.encounter,
        parent=locked,
        version=next_version,
        status=NoteStatus.DRAFT,
        **payload,
    )


@transaction.atomic
def create_lab_order(encounter, *, test_code, requesting_clinician=None, notes=""):
    return LabOrder.objects.create(
        encounter=encounter,
        test_code=test_code,
        requesting_clinician=requesting_clinician,
        notes=notes,
    )


@transaction.atomic
def record_lab_result(
    order, *, result, lab_staff=None, reference_range="", verify=False
):
    lab_result = LabResult.objects.create(
        lab_order=order,
        result=result,
        reference_range=reference_range,
        lab_staff=lab_staff,
        verified=verify,
        verification_time=timezone.now() if verify else None,
    )
    if verify:
        order.status = "Completed"
    elif order.status == "Ordered":
        order.status = "In-Progress"
    order.save(update_fields=["status", "updated_at"])
    return lab_result
