from django.apps import AppConfig


class AuditConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.audit"
    label = "audit"
    verbose_name = "Immutable audit trail"

    def ready(self):
        # Importing connects the record-level signal handlers exactly once.
        from . import signals  # noqa: F401
