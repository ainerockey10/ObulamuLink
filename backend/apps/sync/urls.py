from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.sync.views import SyncEventViewSet

router = DefaultRouter()
router.register("events", SyncEventViewSet, basename="syncevent")

urlpatterns = [path("", include(router.urls))]
