"""Role and permission constants shared across apps."""
from django.db import models


class Role(models.TextChoices):
    """The six product roles. A user may hold more than one only when the
    facility explicitly authorises it (see UserRole)."""

    PATIENT = "patient", "Patient"
    RECEPTIONIST = "receptionist", "Receptionist"
    TRIAGE_NURSE = "triage_nurse", "Triage Nurse"
    DOCTOR = "doctor", "Doctor"
    PHARMACIST = "pharmacist", "Pharmacist"
    ADMINISTRATOR = "administrator", "Administrator"


CLINICAL_ROLES = {Role.DOCTOR, Role.TRIAGE_NURSE, Role.PHARMACIST}
STAFF_ROLES = {
    Role.RECEPTIONIST,
    Role.TRIAGE_NURSE,
    Role.DOCTOR,
    Role.PHARMACIST,
    Role.ADMINISTRATOR,
}


class PermissionCode(models.TextChoices):
    """Fine-grained permission codes used by the administrator console."""

    REGISTER_PATIENT = "register_patient", "Register patient"
    VIEW_PATIENT = "view_patient", "View patient"
    EDIT_PATIENT = "edit_patient", "Edit patient"
    LINK_RECORDS = "link_records", "Link patient records"
    CAPTURE_CONSENT = "capture_consent", "Capture consent"
    BOOK_APPOINTMENT = "book_appointment", "Book appointment"
    MANAGE_QUEUE = "manage_queue", "Manage queue"
    RECORD_VITALS = "record_vitals", "Record vital signs"
    CREATE_NOTE = "create_note", "Create clinical note"
    SIGN_NOTE = "sign_note", "Sign clinical note"
    ORDER_LAB = "order_lab", "Order lab test"
    RECORD_RESULT = "record_result", "Record lab result"
    PRESCRIBE = "prescribe", "Prescribe medicine"
    DISPENSE = "dispense", "Dispense medicine"
    MANAGE_INVENTORY = "manage_inventory", "Manage inventory"
    MANAGE_FACILITY = "manage_facility", "Manage facility configuration"
    VIEW_AUDIT = "view_audit", "View audit trail"
    EXPORT_DATA = "export_data", "Export data"
    MANAGE_SYNC = "manage_sync", "Manage edge synchronisation"
