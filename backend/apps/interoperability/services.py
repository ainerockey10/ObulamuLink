"""HL7 FHIR JSON adapter — PHASE 3 STUB.

These functions intentionally raise NotImplementedError. They document the
intended mapping surface without creating an MVP dependency. Do not wire them
into registration, booking, triage, consultation or dispensing workflows.
"""
from apps.common.exceptions import DomainError

PHASE = "Phase 3 — requires approved NIRA/FHIR integration, consent and facility agreements"


class FHIRNotAvailable(DomainError):
    """Raised when a Phase 3 FHIR operation is attempted in the MVP."""


def _not_implemented(operation):
    raise NotImplementedError(f"FHIR {operation} is {PHASE}.")


def to_fhir_patient(patient, *, consent=None):
    """Map an ObulamuLink Patient to a FHIR Patient resource (Phase 3)."""
    _not_implemented("Patient export")


def from_fhir_patient(resource, *, facility=None):
    """Map an incoming FHIR Patient resource into the local model (Phase 3)."""
    _not_implemented("Patient import")


def to_fhir_encounter(encounter):
    _not_implemented("Encounter export")


def to_fhir_observation(vitals):
    _not_implemented("Observation export")


def to_fhir_condition(encounter):
    _not_implemented("Condition export")


def to_fhir_medication_request(prescription):
    _not_implemented("MedicationRequest export")


def exchange(resource_type, payload, *, target_facility=None, consent=None):
    """Consented exchange with a participating facility (Phase 3)."""
    _not_implemented(f"{resource_type} exchange")
