"""Prescription handoff, medicine listings and dispensing records."""
from django.db import models

from apps.common.models import TimeStampedUUIDModel
from apps.pharmacy.constants import DispensingStatus, Formulation


class Pharmacy(TimeStampedUUIDModel):
    name = models.CharField(max_length=200)
    license_number = models.CharField(max_length=64, unique=True)
    district = models.CharField(max_length=100, blank=True)
    address = models.TextField(blank=True)
    phone = models.CharField(max_length=20, blank=True)
    facility = models.ForeignKey(
        "facilities.Facility", on_delete=models.SET_NULL, null=True, blank=True,
        related_name="pharmacies",
    )
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.name} ({self.license_number})"


class Medicine(TimeStampedUUIDModel):
    name = models.CharField(max_length=200)
    nda_code = models.CharField(max_length=64, unique=True)
    generic_name = models.CharField(max_length=200)
    strength = models.CharField(max_length=64)
    form = models.CharField(max_length=32, choices=Formulation.choices)
    description = models.TextField(blank=True)

    def __str__(self):
        return f"{self.generic_name} {self.strength} {self.form}"


class Prescription(TimeStampedUUIDModel):
    encounter = models.ForeignKey(
        "clinical.Encounter", on_delete=models.PROTECT, related_name="prescriptions"
    )
    prescriber = models.ForeignKey(
        "users.Staff", on_delete=models.SET_NULL, null=True, blank=True,
        related_name="prescriptions",
    )
    nda_generic_code = models.CharField(max_length=64)
    brand = models.CharField(max_length=120, blank=True)
    strength = models.CharField(max_length=64)
    form = models.CharField(max_length=32, choices=Formulation.choices)
    dose = models.CharField(max_length=64)
    frequency = models.CharField(max_length=64)
    duration_days = models.PositiveSmallIntegerField()
    # Safety checks are advisory only and must be reviewed by a professional.
    safety_override = models.BooleanField(default=False)
    safety_override_reason = models.TextField(blank=True)
    target_pharmacy = models.ForeignKey(
        Pharmacy, on_delete=models.SET_NULL, null=True, blank=True,
        related_name="incoming_prescriptions",
    )
    dispensing_status = models.CharField(
        max_length=20, choices=DispensingStatus.choices,
        default=DispensingStatus.PENDING, db_index=True,
    )
    notes = models.TextField(blank=True)

    def __str__(self):
        return f"Prescription({self.nda_generic_code}, {self.dispensing_status})"


class MedicineListing(TimeStampedUUIDModel):
    """Timestamped stock/price report from a participating licensed pharmacy."""

    pharmacy = models.ForeignKey(
        Pharmacy, on_delete=models.CASCADE, related_name="listings"
    )
    medicine = models.ForeignKey(
        Medicine, on_delete=models.PROTECT, related_name="listings"
    )
    nda_code = models.CharField(max_length=64)
    formulation = models.CharField(max_length=64)
    package_details = models.CharField(max_length=120, blank=True)
    stock_qty = models.PositiveIntegerField(default=0)
    price_ugx = models.DecimalField(max_digits=12, decimal_places=2)
    wholesale_ref = models.DecimalField(
        max_digits=12, decimal_places=2, null=True, blank=True
    )
    submitted_at = models.DateTimeField(auto_now_add=True)
    is_stale = models.BooleanField(default=False, db_index=True)
    report_abuse_count = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self):
        return f"{self.nda_code} @ {self.pharmacy} UGX{self.price_ugx}"


class InventoryBatch(TimeStampedUUIDModel):
    pharmacy = models.ForeignKey(
        Pharmacy, on_delete=models.CASCADE, related_name="batches"
    )
    medicine = models.ForeignKey(
        Medicine, on_delete=models.PROTECT, related_name="batches"
    )
    batch_number = models.CharField(max_length=64)
    quantity = models.PositiveIntegerField(default=0)
    expiry_date = models.DateField(null=True, blank=True)
    received_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["pharmacy", "medicine", "batch_number"],
                name="unique_batch_per_pharmacy_medicine",
            )
        ]

    def __str__(self):
        return f"{self.batch_number} ({self.quantity})"


class Dispensation(TimeStampedUUIDModel):
    """Immutable-in-practice record of what was actually dispensed."""

    prescription = models.ForeignKey(
        Prescription, on_delete=models.PROTECT, related_name="dispensations"
    )
    pharmacy = models.ForeignKey(
        Pharmacy, on_delete=models.PROTECT, related_name="dispensations"
    )
    dispensed_by = models.ForeignKey(
        "users.Staff", on_delete=models.SET_NULL, null=True, blank=True,
        related_name="dispensations",
    )
    dispensed_at = models.DateTimeField(auto_now_add=True)
    items = models.JSONField(default=list)
    notes = models.TextField(blank=True)

    def __str__(self):
        return f"Dispensation({self.prescription_id}, {self.dispensed_at:%Y-%m-%d})"
