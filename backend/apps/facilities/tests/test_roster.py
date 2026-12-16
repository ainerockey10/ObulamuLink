"""Roster/availability helpers used by appointment booking."""
from datetime import date, time

from django.contrib.auth import get_user_model
from django.test import TestCase

from apps.facilities.models import DutyRoster, Facility, Specialty
from apps.facilities.services import clinicians_on_duty, roster_for_date
from apps.users.models import Role, Staff

User = get_user_model()


class RosterTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.facility = Facility.objects.create(name="Mbarara HC", code="MBR-HC")
        cls.specialty = Specialty.objects.create(name="General Medicine", code="GEN")
        role = Role.objects.create(name="doctor", is_clinical=True)
        user = User.objects.create_user(
            email="doc@example.org", password="strong-pass-123", facility=cls.facility
        )
        cls.staff = Staff.objects.create(
            user=user, role=role, facility=cls.facility, council_reg_number="UMC-001"
        )
        cls.day = date(2026, 12, 20)
        DutyRoster.objects.create(
            facility=cls.facility, staff=cls.staff, specialty=cls.specialty,
            date=cls.day, shift_start=time(8, 0), shift_end=time(16, 0),
        )
        DutyRoster.objects.create(
            facility=cls.facility, staff=cls.staff, specialty=cls.specialty,
            date=date(2026, 12, 21), shift_start=time(8, 0), shift_end=time(16, 0),
            is_active=False,
        )

    def test_roster_for_date_only_returns_active(self):
        self.assertEqual(1, roster_for_date(self.facility, self.day).count())
        self.assertEqual(0, roster_for_date(self.facility, date(2026, 12, 21)).count())

    def test_clinicians_on_duty(self):
        self.assertEqual({self.staff.id}, clinicians_on_duty(self.facility, self.day))
        self.assertEqual(
            set(), clinicians_on_duty(self.facility, self.day, Specialty.objects.create(name="Paediatrics", code="PAED"))
        )
