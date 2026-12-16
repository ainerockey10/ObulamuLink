from django.db import models


class EventType(models.TextChoices):
    CREATE = "Create", "Create"
    UPDATE = "Update", "Update"
    DELETE = "Delete", "Delete"


class SyncStatus(models.TextChoices):
    PENDING = "Pending", "Pending"
    SYNCED = "Synced", "Synced"
    FAILED = "Failed", "Failed"
    CONFLICT = "Conflict", "Conflict"


class ConflictPolicy(models.TextChoices):
    SERVER_WINS = "Server-Wins", "Server wins (signed/clinical records)"
    LOCAL_WINS = "Local-Wins", "Local wins (offline correction)"
    MANUAL = "Manual", "Manual review required"
