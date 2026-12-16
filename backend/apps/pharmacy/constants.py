from django.db import models


class DispensingStatus(models.TextChoices):
    PENDING = "Pending", "Pending"
    PARTIAL = "Partial", "Partial"
    DISPENSED = "Dispensed", "Dispensed"
    CANCELLED = "Cancelled", "Cancelled"


class Formulation(models.TextChoices):
    TABLET = "tablet", "Tablet"
    CAPSULE = "capsule", "Capsule"
    SUSPENSION = "suspension", "Suspension"
    INJECTION = "injection", "Injection"
    SYRUP = "syrup", "Syrup"
    TOPICAL = "topical", "Topical"
    OTHER = "other", "Other"
