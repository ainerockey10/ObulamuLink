"""Audit append-only guarantees and context capture."""
from django.test import RequestFactory, TestCase

from apps.audit.constants import AuditOperation
from apps.audit.models import AuditLog
from apps.audit.services import record_audit
from apps.common.exceptions import ImmutableRecordError


class AuditTests(TestCase):
    def _log(self):
        return record_audit(
            target_entity="patients.Patient",
            operation=AuditOperation.INSERT,
            details={"note": "unit test"},
        )

    def test_audit_log_is_created(self):
        entry = self._log()
        self.assertEqual(AuditOperation.INSERT, entry.operation)
        self.assertEqual("patients.Patient", entry.target_entity)
        self.assertEqual(1, AuditLog.objects.count())

    def test_audit_record_cannot_be_modified(self):
        entry = self._log()
        entry.details = {"tampered": True}
        with self.assertRaises(ImmutableRecordError):
            entry.save()

    def test_audit_record_cannot_be_deleted(self):
        entry = self._log()
        with self.assertRaises(ImmutableRecordError):
            entry.delete()
        with self.assertRaises(ImmutableRecordError):
            AuditLog.objects.filter(pk=entry.pk).delete()
        with self.assertRaises(ImmutableRecordError):
            AuditLog.objects.filter(pk=entry.pk).update(operation="SELECT")

    def test_request_context_is_captured(self):
        request = RequestFactory().get("/api/v1/patients/patients/", REMOTE_ADDR="127.0.0.1")
        request.user = type("Anon", (), {"is_authenticated": False})()
        entry = record_audit(
            target_entity="HTTP:/api/v1/patients/patients/",
            operation=AuditOperation.SELECT,
            request=request,
        )
        self.assertEqual("127.0.0.1", entry.ip_address)

    def test_domain_signal_creates_record_level_event(self):
        from apps.facilities.models import Facility
        from apps.patients.services import register_patient

        facility = Facility.objects.create(name="Audit HC", code="AUD-HC")
        register_patient(legal_name="Audited Patient", nin="RA8080808", facility=facility)
        self.assertTrue(
            AuditLog.objects.filter(
                target_entity="patients.Patient", operation=AuditOperation.INSERT
            ).exists()
        )
