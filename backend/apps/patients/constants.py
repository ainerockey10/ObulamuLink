from django.db import models


class NINStatus(models.TextChoices):
    """Identity status. A typed/scanned NIN is NEVER NIRA-Verified until a
    formal, approved NIRA integration is active."""

    UNVERIFIED = "Unverified", "Unverified"
    NIRA_VERIFIED = "NIRA-Verified", "NIRA-Verified"
    TEMPORARY_ID = "Temporary-ID", "Temporary-ID"


class Sex(models.TextChoices):
    FEMALE = "female", "Female"
    MALE = "male", "Male"
    INTERSEX = "intersex", "Intersex"
    UNKNOWN = "unknown", "Unknown / prefer not to say"


class SharingScope(models.TextChoices):
    INTERNAL_FACILITY_ONLY = "internal_facility_only", "Internal facility only"
    ENROLLED_NETWORK = "enrolled_network", "Enrolled network"
    REFERRAL_SPECIFIC = "referral_specific", "Referral specific"
