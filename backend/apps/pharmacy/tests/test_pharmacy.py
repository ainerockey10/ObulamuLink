"""7-day listing staleness and inventory-safe dispensing."""
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.test import TestCase
from django.utils import timezone

from apps.clinical.models import Encounter
from apps.common.exceptions import DispensingError
from apps.facilities.models import Facility
from apps.patients.services import register_patient
from apps.pharmacy.constants import DispensingStatus
from apps.pharmacy.models import (
    InventoryBatch,
    Medicine,
    MedicineListing,
    Pharmacy,
    Prescription,
)
from apps.pharmacy.services import (
    create_prescription,
    dispense_prescription,
    refresh_stale_flags,
)
from apps.users.models import Role, Staff

User = get_user_model()


class PharmacyTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.facility = Facility.objects.create(name="Kampala HC", code="PH-HC")
        cls.pharmacy = Pharmacy.objects.create(
            name="Community Pharmacy", license_number="NDA-001", district="Kampala"
        )
        cls.medicine = Medicine.objects.create(
            name="Paracetamol", nda_code="NDA-PARA-500", generic_name="Paracetamol",
            strength="500mg", form="tablet",
        )
        patient = register_patient(
            legal_name="Pharmacy Patient", nin="RA7070707", facility=cls.facility
        )
        role = Role.objects.create(name="doctor", is_clinical=True)
        user = User.objects.create_user(
            email="prescriber@example.org", password="strong-pass-123",
            facility=cls.facility,
        )
        cls.staff = Staff.objects.create(user=user, role=role, facility=cls.facility)
        encounter = Encounter.objects.create(
            patient=patient, clinician=cls.staff, facility=cls.facility,
            symptoms="Pain", status="Completed",
        )
        cls.prescription = create_prescription(
            encounter=encounter,
            nda_generic_code="NDA-PARA-500",
            strength="500mg",
            form="tablet",
            dose="1 tablet",
            frequency="3 times daily",
            duration_days=5,
            prescriber=cls.staff,
        )

    def _listing(self, **kwargs):
        defaults = dict(
            pharmacy=self.pharmacy, medicine=self.medicine, nda_code="NDA-PARA-500",
            formulation="500mg tablet", package_details="blister of 20",
            stock_qty=100, price_ugx="2000.00", wholesale_ref="1500.00",
        )
        defaults.update(kwargs)
        return MedicineListing.objects.create(**defaults)

    def test_listing_becomes_stale_after_seven_days_and_fresh_when_updated(self):
        listing = self._listing()
        old = timezone.now() - timedelta(days=8)
        MedicineListing.objects.filter(pk=listing.pk).update(updated_at=old)
        result = refresh_stale_flags()
        self.assertEqual(1, result["newly_stale"])
        listing.refresh_from_db()
        self.assertTrue(listing.is_stale)

        listing.price_ugx = "1800.00"
        listing.save()
        result = refresh_stale_flags()
        self.assertEqual(1, result["newly_fresh"])
        listing.refresh_from_db()
        self.assertFalse(listing.is_stale)

    def test_dispensing_decrements_inventory_and_marks_prescription(self):
        batch = InventoryBatch.objects.create(
            pharmacy=self.pharmacy, medicine=self.medicine,
            batch_number="B-2026-01", quantity=20,
        )
        dispensation = dispense_prescription(
            prescription=self.prescription, pharmacy=self.pharmacy,
            items=[{"batch_id": str(batch.id), "quantity": 6}], staff=self.staff,
        )
        batch.refresh_from_db()
        self.prescription.refresh_from_db()
        self.assertEqual(14, batch.quantity)
        self.assertEqual(DispensingStatus.DISPENSED, self.prescription.dispensing_status)
        self.assertEqual(6, dispensation.items[0]["quantity"])

    def test_cannot_dispense_more_than_available_stock(self):
        batch = InventoryBatch.objects.create(
            pharmacy=self.pharmacy, medicine=self.medicine,
            batch_number="B-2026-02", quantity=2,
        )
        with self.assertRaises(DispensingError):
            dispense_prescription(
                prescription=self.prescription, pharmacy=self.pharmacy,
                items=[{"batch_id": str(batch.id), "quantity": 5}], staff=self.staff,
            )
        self.assertEqual(2, InventoryBatch.objects.get(pk=batch.pk).quantity)

    def test_safety_override_requires_a_reason(self):
        with self.assertRaises(DispensingError):
            create_prescription(
                encounter=self.prescription.encounter,
                nda_generic_code="NDA-AMOX", strength="500mg", form="capsule",
                dose="1 capsule", frequency="twice daily", duration_days=7,
                safety_override=True, safety_override_reason="",
            )
