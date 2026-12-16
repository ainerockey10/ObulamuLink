from django.db import models


class TriageCategory(models.TextChoices):
    EMERGENCY = "Emergency", "Emergency"
    PRIORITY = "Priority", "Priority"
    ROUTINE = "Routine", "Routine"


class EncounterStatus(models.TextChoices):
    TRIAGE = "Triage", "Triage"
    IN_CONSULTATION = "In-Consultation", "In consultation"
    COMPLETED = "Completed", "Completed"
    CANCELLED = "Cancelled", "Cancelled"


class NoteStatus(models.TextChoices):
    DRAFT = "Draft", "Draft"
    SIGNED = "Signed", "Signed"


class LabOrderStatus(models.TextChoices):
    ORDERED = "Ordered", "Ordered"
    COLLECTED = "Collected", "Collected"
    IN_PROGRESS = "In-Progress", "In progress"
    COMPLETED = "Completed", "Completed"
    CANCELLED = "Cancelled", "Cancelled"
