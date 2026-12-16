"""Configuration entities owned by an administrator."""
from django.db import models

from apps.common.models import TimeStampedUUIDModel


class Facility(TimeStampedUUIDModel):
    name = models.CharField(max_length=200)
    code = models.CharField(max_length=32, unique=True)
    district = models.CharField(max_length=100, blank=True)
    address = models.TextField(blank=True)
    phone = models.CharField(max_length=20, blank=True)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.name} ({self.code})"


class Department(TimeStampedUUIDModel):
    facility = models.ForeignKey(
        Facility, on_delete=models.CASCADE, related_name="departments"
    )
    name = models.CharField(max_length=120)
    code = models.CharField(max_length=32)
    is_active = models.BooleanField(default=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["facility", "code"], name="unique_department_code_per_facility"
            )
        ]

    def __str__(self):
        return f"{self.name} - {self.facility.code}"


class Specialty(TimeStampedUUIDModel):
    """Clinical specialty, e.g. General Medicine, Paediatrics, Obstetrics."""

    name = models.CharField(max_length=120, unique=True)
    code = models.CharField(max_length=32, unique=True)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.name


class DutyRoster(TimeStampedUUIDModel):
    """A clinician's scheduled shift for a specialty on a given date."""

    facility = models.ForeignKey(
        Facility, on_delete=models.CASCADE, related_name="duty_rosters"
    )
    staff = models.ForeignKey(
        "users.Staff", on_delete=models.CASCADE, related_name="duty_rosters"
    )
    specialty = models.ForeignKey(
        Specialty, on_delete=models.PROTECT, related_name="duty_rosters"
    )
    date = models.DateField()
    shift_start = models.TimeField()
    shift_end = models.TimeField()
    is_active = models.BooleanField(default=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["staff", "date", "shift_start"],
                name="unique_staff_shift_per_day",
            )
        ]
        ordering = ["date", "shift_start"]

    def __str__(self):
        return f"{self.staff} - {self.specialty.code} {self.date} {self.shift_start}-{self.shift_end}"
