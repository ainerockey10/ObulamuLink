"""Facility configuration read helpers used by booking and queue services."""
from apps.facilities.models import Department, DutyRoster, Specialty


def active_departments(facility):
    return Department.objects.filter(facility=facility, is_active=True)


def active_specialties():
    return Specialty.objects.filter(is_active=True)


def roster_for_date(facility, date, specialty=None):
    """Active duty rosters for a facility on a date, optionally by specialty."""
    qs = DutyRoster.objects.select_related("staff", "staff__user", "specialty").filter(
        facility=facility, date=date, is_active=True, staff__active=True
    )
    if specialty is not None:
        qs = qs.filter(specialty=specialty)
    return qs


def clinicians_on_duty(facility, date, specialty=None):
    """Distinct staff scheduled on a given date (for booking availability)."""
    return {
        roster.staff_id for roster in roster_for_date(facility, date, specialty)
    }
