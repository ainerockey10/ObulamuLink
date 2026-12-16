"""Root URL configuration.

APIs are versioned. Phase 1 lives under /api/v1/. The FHIR interoperability
adapter is mounted under /api/v3/ and is explicitly a Phase 3 stub — it is NOT
part of the MVP dependency path.
"""
from django.contrib import admin
from django.urls import include, path
from rest_framework.authtoken.views import obtain_auth_token

api_v1 = [
    path("auth/token/", obtain_auth_token, name="api-token"),
    path("users/", include("apps.users.urls")),
    path("facilities/", include("apps.facilities.urls")),
    path("patients/", include("apps.patients.urls")),
    path("appointments/", include("apps.appointments.urls")),
    path("clinical/", include("apps.clinical.urls")),
    path("pharmacy/", include("apps.pharmacy.urls")),
    path("audit/", include("apps.audit.urls")),
    path("notifications/", include("apps.notifications.urls")),
    path("sync/", include("apps.sync.urls")),
]

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/", include(api_v1)),
    # Phase 3 only. Kept behind a separate version prefix and clearly marked.
    path("api/v3/interop/", include("apps.interoperability.urls")),
]
