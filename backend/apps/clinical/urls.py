from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.clinical.views import (
    EncounterViewSet,
    LabOrderViewSet,
    LabResultViewSet,
    SOAPNoteViewSet,
)

router = DefaultRouter()
router.register("encounters", EncounterViewSet, basename="encounter")
router.register("notes", SOAPNoteViewSet, basename="soapnote")
router.register("lab-orders", LabOrderViewSet, basename="laborder")
router.register("lab-results", LabResultViewSet, basename="labresult")

urlpatterns = [path("", include(router.urls))]
