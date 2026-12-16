from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.pharmacy.views import (
    DispensationViewSet,
    InventoryBatchViewSet,
    MedicineListingViewSet,
    MedicineViewSet,
    PharmacyViewSet,
    PrescriptionViewSet,
)

router = DefaultRouter()
router.register("pharmacies", PharmacyViewSet, basename="pharmacy")
router.register("medicines", MedicineViewSet, basename="medicine")
router.register("prescriptions", PrescriptionViewSet, basename="prescription")
router.register("listings", MedicineListingViewSet, basename="medicinelisting")
router.register("inventory", InventoryBatchViewSet, basename="inventorybatch")
router.register("dispensations", DispensationViewSet, basename="dispensation")

urlpatterns = [path("", include(router.urls))]
