"""Reserved Phase 3 namespace. Not in the MVP dependency path."""
from django.urls import path

from apps.interoperability.views import Phase3PlaceholderView

urlpatterns = [path("", Phase3PlaceholderView.as_view(), name="fhir-phase3-placeholder")]
