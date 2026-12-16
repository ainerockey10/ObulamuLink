"""Identity-status rule, encryption, temporary IDs and record linkage."""
from django.contrib.auth import get_user_model
from django.db import connection
from django.test import TestCase

from apps.common.exceptions import IdentityError
from apps.facilities.models import Facility
from apps.patients.constants import NINStatus, SharingScope
from apps.patients.models import Patient
from apps.patients.services import (
    capture_consent,
    find_duplicates,
    link_records,
    normalise_nin,
    register_patient,
    resolve_nin_status,
)
from apps.users.models import Role, Staff

User = get_user_model()


class IdentityTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.facility = Facility.objects.create(name="Kampala HC", code="KLA-HC")
        role = Role.objects.create(name="receptionist")
        user = User.objects.create_user(
            email="rec@example.org", password="strong-pass-123", facility=cls.facility
        )
        cls.staff = Staff.objects.create(
            user=user, role=role, facility=cls.facility
        )

    def test_typed_nin_is_never_nira_verified_and_is_encrypted(self):
        patient = register_patient(
            legal_name="Alice Tumusiime", nin="CM 1234 5678 9012",
            facility=self.facility, staff=self.staff,
        )
        self.assertEqual(NINStatus.UNVERIFIED, patient.nin_status)

        # Decrypted on read via the field; raw DB value differs from plaintext.
        self.assertEqual("CM123456789012", patient.nin)
        placeholder = "%s" if connection.vendor == "postgresql" else "?"
        with connection.cursor() as cursor:
            cursor.execute(
                f"SELECT nin FROM patients_patient WHERE id = {placeholder}",
                [str(patient.id)],
            )
            raw = cursor.fetchone()[0]
        self.assertNotEqual("CM123456789012", raw)
        self.assertIsNotNone(patient.nin_hash)

    def test_nira_verified_flag_ignored_until_integration_enabled(self):
        # NIRA_LIVE_VERIFICATION_ENABLED defaults to False in testing settings.
        self.assertEqual(NINStatus.UNVERIFIED, resolve_nin_status("CM123456789012", True))
        patient = register_patient(
            legal_name="Bob", nin="CM999", facility=self.facility,
            nira_verified=True, staff=self.staff,
        )
        self.assertEqual(NINStatus.UNVERIFIED, patient.nin_status)

    def test_missing_identity_produces_temporary_id(self):
        patient = register_patient(
            legal_name="Emergency Child", facility=self.facility, staff=self.staff
        )
        self.assertEqual(NINStatus.TEMPORARY_ID, patient.nin_status)
        self.assertIsNone(patient.nin)
        self.assertTrue(patient.temporary_id.startswith("KLA-HC-T-"))

    def test_duplicate_detection_by_nin_hash(self):
        first = register_patient(
            legal_name="Jane A", nin="   RA 1234 567 ", facility=self.facility
        )
        register_patient(
            legal_name="Jane B", nin="RA1234567", facility=self.facility
        )
        matches = find_duplicates(nin="RA1234567")
        self.assertEqual(2, matches.count())
        self.assertIn(first, matches)
        self.assertEqual("RA1234567", normalise_nin(" RA 1234 567 "))

    def test_link_records_moves_dependents_and_preserves_history(self):
        temp = register_patient(
            legal_name="Unidentified", facility=self.facility, force_temporary=True
        )
        verified = register_patient(
            legal_name="Confirmed Person", nin="RA9988776", facility=self.facility
        )
        # A dependent encounter follows the merged patient.
        from apps.clinical.models import Encounter

        enc = Encounter.objects.create(
            patient=temp, clinician=self.staff, facility=self.facility,
            symptoms="Fever", status="Triage",
        )
        link_records(primary=verified, secondary=temp, staff=self.staff, reason="NIN confirmed")
        temp.refresh_from_db()
        enc.refresh_from_db()
        self.assertEqual(verified.id, enc.patient_id)
        self.assertEqual(verified.id, temp.merged_into_id)
        self.assertFalse(temp.active)

    def test_capture_and_revoke_granular_consent(self):
        patient = register_patient(
            legal_name="Consent Test", nin="RA1122334", facility=self.facility
        )
        consent = capture_consent(
            patient=patient,
            sharing_scope=SharingScope.ENROLLED_NETWORK,
            authorised_facilities=[self.facility],
            captured_by=self.staff,
            signature_indicator=True,
        )
        self.assertTrue(consent.is_active)
        self.assertEqual(1, consent.authorised_facilities.count())
        from apps.patients.services import revoke_consent

        revoke_consent(consent)
        self.assertFalse(consent.is_active)
        self.assertIsNotNone(consent.revocation_at)
