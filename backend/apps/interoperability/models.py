"""No persistence model is required for the Phase 3 adapter.

FHIR exchange is a Phase 3 capability. It needs consent, facility authorisation,
agreed FHIR profiles (Patient, Encounter, Observation, Condition,
MedicationRequest) and agreements with participating systems before any code is
activated. Nothing in Phase 1 imports this app at runtime.
"""
