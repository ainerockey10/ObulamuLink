"""Triage override reason, explicit note signing and historical versions."""
from django.contrib.auth import get_user_model
from django.test import TestCase

from apps.clinical.constants import NoteStatus, TriageCategory
from apps.clinical.models import Encounter, SOAPNote
from apps.clinical.services import (
    confirm_triage,
    correct_signed_note,
    record_vitals,
    save_soap_draft,
    sign_soap_note,
)
from apps.common.exceptions import ClinicalStateError
from apps.facilities.models import Facility
from apps.patients.services import register_patient
from apps.users.models import Role, Staff

User = get_user_model()


class ClinicalTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.facility = Facility.objects.create(name="Kampala HC", code="CLN-HC")
        cls.patient = register_patient(
            legal_name="Clinical Patient", nin="RA6060606", facility=cls.facility
        )
        role = Role.objects.create(name="doctor", is_clinical=True)
        user = User.objects.create_user(
            email="clinician@example.org", password="strong-pass-123",
            facility=cls.facility,
        )
        cls.staff = Staff.objects.create(user=user, role=role, facility=cls.facility)
        cls.encounter = Encounter.objects.create(
            patient=cls.patient, clinician=cls.staff, facility=cls.facility,
            symptoms="Fever and headache", status="Triage",
        )

    def test_vitals_are_structured(self):
        vitals = record_vitals(
            self.encounter,
            data={
                "temperature_c": "38.5", "bp_systolic_mmhg": 120,
                "bp_diastolic_mmhg": 80, "pulse_bpm": 88,
                "spo2_percent": "98", "weight_kg": "62.5",
            },
            staff=self.staff,
        )
        self.assertEqual("38.50", str(vitals.temperature_c))
        self.assertEqual(1, self.encounter.vitals.count())

    def test_overriding_suggested_urgency_requires_reason(self):
        with self.assertRaises(ClinicalStateError):
            confirm_triage(
                self.encounter,
                suggested_category=TriageCategory.EMERGENCY,
                confirmed_category=TriageCategory.ROUTINE,
                staff=self.staff,
            )
        confirm_triage(
            self.encounter,
            suggested_category=TriageCategory.EMERGENCY,
            confirmed_category=TriageCategory.ROUTINE,
            staff=self.staff,
            reason="Reassessed after antipyretic; stable observations.",
        )
        self.encounter.refresh_from_db()
        self.assertEqual(TriageCategory.ROUTINE, self.encounter.triage_category)
        self.assertTrue(self.encounter.triage_override_reason)

    def test_note_is_draft_until_explicitly_signed(self):
        note = save_soap_draft(
            self.encounter,
            data={
                "subjective": "Headache for 2 days",
                "objective": "Temp 38.5",
                "assessment": "Malaria likely",
                "plan": "RDT and treatment",
            },
            staff=self.staff,
        )
        self.assertEqual(NoteStatus.DRAFT, note.status)
        signed = sign_soap_note(note, staff=self.staff)
        self.assertEqual(NoteStatus.SIGNED, signed.status)
        self.assertEqual(self.staff.id, signed.signed_by_id)
        self.assertIsNotNone(signed.signed_at)

    def test_correction_creates_new_version_and_preserves_signed_original(self):
        note = save_soap_draft(
            self.encounter, data={"subjective": "Original", "plan": "Rest"}, staff=self.staff
        )
        sign_soap_note(note, staff=self.staff)
        original_signed_at = note.signed_at
        revision = correct_signed_note(
            note, data={"subjective": "Corrected history"}, staff=self.staff
        )
        note.refresh_from_db()
        self.assertEqual(NoteStatus.SIGNED, note.status)
        self.assertEqual(original_signed_at, note.signed_at)
        self.assertEqual("Original", note.subjective)
        self.assertEqual(2, revision.version)
        self.assertEqual(note.id, revision.parent_id)
        self.assertEqual(NoteStatus.DRAFT, revision.status)
        self.assertEqual(2, SOAPNote.objects.filter(encounter=self.encounter).count())

    def test_empty_note_cannot_be_signed(self):
        note = save_soap_draft(self.encounter, data={}, staff=self.staff)
        with self.assertRaises(ClinicalStateError):
            sign_soap_note(note, staff=self.staff)
