"""Double-booking prevention and queue ticket generation."""
from datetime import timedelta
from concurrent.futures import ThreadPoolExecutor

from django.contrib.auth import get_user_model
from django.test import TestCase
from django.utils import timezone

from apps.appointments.constants import AppointmentStatus, QueueStatus
from apps.appointments.models import Appointment, AppointmentSlot
from apps.appointments.services import (
    book_appointment,
    call_next_ticket,
    check_in_appointment,
)
from apps.common.exceptions import DoubleBookingError
from apps.facilities.models import Facility, Specialty
from apps.patients.services import register_patient
from apps.users.models import Role, Staff

User = get_user_model()


class BookingTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.facility = Facility.objects.create(name="Jinja HC", code="JIN-HC")
        cls.specialty = Specialty.objects.create(name="General Medicine", code="GEN")
        role = Role.objects.create(name="doctor", is_clinical=True)
        user = User.objects.create_user(
            email="doc2@example.org", password="strong-pass-123", facility=cls.facility
        )
        cls.staff = Staff.objects.create(user=user, role=role, facility=cls.facility)
        cls.slot = AppointmentSlot.objects.create(
            facility=cls.facility,
            specialty=cls.specialty,
            clinician=cls.staff,
            start=timezone.now() + timedelta(days=1),
            end=timezone.now() + timedelta(days=1, hours=1),
            capacity=1,
        )

    def _patient(self, name, nin):
        return register_patient(legal_name=name, nin=nin, facility=self.facility)

    def test_second_booking_on_capacity_one_slot_is_rejected(self):
        book_appointment(
            patient=self._patient("First Patient", "RA1111111"),
            clinician=self.staff,
            specialty=self.specialty,
            slot=self.slot,
        )
        with self.assertRaises(DoubleBookingError):
            book_appointment(
                patient=self._patient("Second Patient", "RA2222222"),
                clinician=self.staff,
                specialty=self.specialty,
                slot=self.slot,
            )
        self.assertEqual(1, Appointment.objects.filter(slot=self.slot).count())

    def test_cancelled_appointment_frees_the_slot(self):
        appointment = book_appointment(
            patient=self._patient("Third Patient", "RA3333333"),
            clinician=self.staff,
            specialty=self.specialty,
            slot=self.slot,
        )
        appointment.status = AppointmentStatus.CANCELLED
        appointment.save(update_fields=["status"])
        again = book_appointment(
            patient=self._patient("Fourth Patient", "RA4444444"),
            clinician=self.staff,
            specialty=self.specialty,
            slot=self.slot,
        )
        self.assertIsNotNone(again.id)

    def test_check_in_creates_queue_ticket_and_call_next(self):
        appointment = book_appointment(
            patient=self._patient("Fifth Patient", "RA5555555"),
            clinician=self.staff,
            specialty=self.specialty,
            slot=self.slot,
        )
        appointment, ticket = check_in_appointment(appointment)
        self.assertEqual(AppointmentStatus.CHECKED_IN, appointment.status)
        self.assertEqual(QueueStatus.WAITING, ticket.status)
        self.assertTrue(ticket.ticket_number.startswith("JIN-HC-"))
        called = call_next_ticket(facility=self.facility)
        self.assertEqual(ticket.id, called.id)
        self.assertEqual(QueueStatus.IN_CONSULTATION, called.status)
