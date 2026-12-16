from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.patients.views import ConsentViewSet, PatientViewSet

router = DefaultRouter()
router.register("patients", PatientViewSet, basename="patient")
router.register("consents", ConsentViewSet, basename="consent")

urlpatterns = [path("", include(router.urls))]
