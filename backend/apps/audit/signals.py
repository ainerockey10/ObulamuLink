"""Record-level audit signals.

Tracks the sensitive domain records listed in the blueprint. The contextvar
set by AuditMiddleware attributes each change to the acting staff member.
"""
from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

from apps.audit.constants import AuditOperation
from apps.audit.services import record_audit
from apps.clinical.models import Encounter, SOAPNote
from apps.patients.models import Consent, Patient
from apps.pharmacy.models import Dispensation, Prescription

TRACKED_MODELS = (Patient, Consent, Encounter, SOAPNote, Prescription, Dispensation)


def _log(sender, instance, operation, details):
    if details.get("raw"):
        return
    record_audit(
        target_entity=sender._meta.label,
        target_record_uuid=getattr(instance, "pk", None),
        operation=operation,
        details={"model": sender._meta.label, "action": operation},
    )


@receiver(post_save, dispatch_uid="obulamu_audit_post_save")
def audit_post_save(sender, instance, created, raw, **kwargs):
    if sender not in TRACKED_MODELS or raw:
        return
    _log(
        sender,
        instance,
        AuditOperation.INSERT if created else AuditOperation.UPDATE,
        kwargs,
    )


@receiver(post_delete, dispatch_uid="obulamu_audit_post_delete")
def audit_post_delete(sender, instance, **kwargs):
    if sender not in TRACKED_MODELS:
        return
    _log(sender, instance, AuditOperation.DELETE, kwargs)
