from django.apps import AppConfig


class InteroperabilityConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.interoperability"
    label = "interoperability"
    verbose_name = "FHIR interoperability (Phase 3 stub)"
