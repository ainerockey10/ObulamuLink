"""Identity, consent, duplicate-detection and record-linkage business rules."""
import hashlib
import hmac
import uuid

from django.conf import settings
from django.db import transaction
from django.utils import timezone

from apps.common.exceptions import IdentityError
from apps.patients.constants import NINStatus, SharingScope
from apps.patients.models import Consent, Patient


def normalise_nin(nin):
    """Strip spaces/separators and uppercase for consistent hashing/storage."""
    if not nin:
        return ""
    return "".join(str(nin).split()).upper()


def nin_hash_value(nin):
    """Keyed hash used ONLY for duplicate detection (never as a primary key)."""
    normalised = normalise_nin(nin)
    if not normalised:
        return None
    key = str(getattr(settings, "NIN_HASH_KEY", "")).encode("utf-8")
    return hmac.new(key, normalised.encode("utf-8"), hashlib.sha256).hexdigest()


def resolve_nin_status(typed_nin=None, nira_verified=False):
    """Apply the two-track identity rule.

    A typed or scanned NIN is Unverified until formal NIRA verification is
    approved AND enabled by configuration. If no identifier is available the
    patient uses a Temporary-ID so emergency care is never delayed.
    """
    nira_live = bool(getattr(settings, "NIRA_LIVE_VERIFICATION_ENABLED", False))
    if nira_verified and nira_live:
        return NINStatus.NIRA_VERIFIED
    if typed_nin:
        return NINStatus.UNVERIFIED
    return NINStatus.TEMPORARY_ID


def generate_temporary_id(facility):
    """Generate a unique facility-scoped temporary identifier."""
    prefix = "".join(ch for ch in (facility.code if facility else "OL").upper() if ch.isalnum())
    prefix = prefix[:12] or "OL"
    while True:
        candidate = f"{prefix}-T-{uuid.uuid4().hex[:8].upper()}"
        if not Patient.objects.filter(temporary_id=candidate).exists():
            return candidate


@transaction.atomic
def register_patient(
    *,
    legal_name,
    facility=None,
    nin=None,
    dob=None,
    sex=None,
    phone="",
    address="",
    allergies="",
    next_of_kin="",
    staff=None,
    nira_verified=False,
    force_temporary=False,
):
    """Create a patient with the correct identity state.

    Called by the API serializer and by reception workflows. Business rules
    live here, not in the view.
    """
    if not legal_name or not legal_name.strip():
        raise IdentityError("A legal name is required to register a patient.")

    normalised = "" if force_temporary else normalise_nin(nin)
    if force_temporary:
        status = NINStatus.TEMPORARY_ID
        normalised = ""
    else:
        status = resolve_nin_status(normalised, nira_verified)

    temporary_id = None
    if status == NINStatus.TEMPORARY_ID:
        temporary_id = generate_temporary_id(facility)

    patient = Patient.objects.create(
        registered_facility=facility,
        nin=normalised or None,
        nin_hash=nin_hash_value(normalised) if normalised else None,
        nin_status=status,
        temporary_id=temporary_id,
        legal_name=legal_name.strip(),
        dob=dob,
        sex=sex or "unknown",
        phone=phone or "",
        address=address or "",
        allergies=allergies or "",
        next_of_kin=next_of_kin or "",
    )
    return patient


def find_duplicates(*, legal_name=None, dob=None, phone=None, nin=None):
    """Best-effort duplicate candidates: NIN hash first, then phone/name/DOB.

    Because NIN ciphertext is randomised we cannot SQL-match it; the HMAC
    column gives us deterministic matching without exposing the identifier.
    """
    matches = Patient.objects.filter(active=True)
    hashed = nin_hash_value(nin)
    if hashed:
        return matches.filter(nin_hash=hashed)

    from django.db.models import Q

    query = Q()
    if phone:
        query |= Q(phone=phone)
    if legal_name and dob:
        query |= Q(legal_name__iexact=legal_name.strip(), dob=dob)
    if not query:
        return Patient.objects.none()
    return matches.filter(query).distinct()


@transaction.atomic
def capture_consent(
    *,
    patient,
    sharing_scope,
    authorised_facilities=(),
    captured_by=None,
    signature_indicator=False,
    notes="",
):
    """Record explicit, granular, revocable consent."""
    if sharing_scope not in [value for value, _label in SharingScope.choices]:
        raise IdentityError("Unknown consent sharing scope.")
    consent = Consent.objects.create(
        patient=patient,
        sharing_scope=sharing_scope,
        captured_by=captured_by,
        signature_indicator=signature_indicator,
        notes=notes,
    )
    if authorised_facilities:
        consent.authorised_facilities.set(authorised_facilities)
    return consent


@transaction.atomic
def revoke_consent(consent, *, at=None, staff=None):
    """Revocation is timestamped; historic consent rows are never deleted."""
    if consent.revocation_at is not None:
        return consent
    consent.revocation_at = at or timezone.now()
    consent.notes = (consent.notes + "\nRevoked.").strip()
    consent.save(update_fields=["revocation_at", "notes", "updated_at"])
    return consent


@transaction.atomic
def link_records(*, primary, secondary, staff, reason=""):
    """Merge a temporary/duplicate record into a verified primary record.

    Uses row locks and moves dependent rows to the surviving UUID. The merge
    is auditable (model-level audit signals record the updates) and reversible
    only through a new, separately audited correction — never a hard delete.
    """
    if primary.pk == secondary.pk:
        raise IdentityError("Cannot link a patient record to itself.")
    locked = list(
        Patient.objects.select_for_update().filter(pk__in=[primary.pk, secondary.pk])
    )
    by_id = {p.pk: p for p in locked}
    primary, secondary = by_id[primary.pk], by_id[secondary.pk]

    # Re-point dependent records to the surviving patient UUID.
    from apps.appointments.models import Appointment, QueueTicket
    from apps.clinical.models import Encounter
    from apps.patients.models import Consent

    Appointment.objects.filter(patient=secondary).update(patient=primary)
    QueueTicket.objects.filter(patient=secondary).update(patient=primary)
    Encounter.objects.filter(patient=secondary).update(patient=primary)
    Consent.objects.filter(patient=secondary).update(patient=primary)

    secondary.merged_into = primary
    secondary.active = False
    secondary.save(update_fields=["merged_into", "active", "updated_at"])
    return primary
