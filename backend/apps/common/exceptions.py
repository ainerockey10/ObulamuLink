"""Domain-level exceptions.

Services raise these; views translate them into appropriate HTTP responses.
Keeping them here avoids leaking ORM/gateway details into the API layer.
"""


class DomainError(Exception):
    """Base class for all expected business-rule violations."""


class IdentityError(DomainError):
    """Invalid or missing patient identity/NIN state."""


class DoubleBookingError(DomainError):
    """A clinician/slot is already reserved for an active appointment."""


class ImmutableRecordError(DomainError):
    """An attempt was made to modify or delete a protected record."""


class ClinicalStateError(DomainError):
    """Invalid transition in a clinical workflow (e.g. editing a signed note)."""


class DispensingError(DomainError):
    """Invalid prescription or inventory state during dispensing."""


class GatewayError(DomainError):
    """An external gateway (SMS) failed after retries."""


class SyncConflictError(DomainError):
    """A sync event conflicts with the local record and needs resolution."""
