from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.facilities.views import (
    DepartmentViewSet,
    DutyRosterViewSet,
    FacilityViewSet,
    SpecialtyViewSet,
)

router = DefaultRouter()
router.register("facilities", FacilityViewSet, basename="facility")
router.register("departments", DepartmentViewSet, basename="department")
router.register("specialties", SpecialtyViewSet, basename="specialty")
router.register("duty-rosters", DutyRosterViewSet, basename="dutyroster")

urlpatterns = [path("", include(router.urls))]
