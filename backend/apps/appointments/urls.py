from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.appointments.views import (
    AppointmentSlotViewSet,
    AppointmentViewSet,
    QueueTicketViewSet,
)

router = DefaultRouter()
router.register("slots", AppointmentSlotViewSet, basename="appointmentslot")
router.register("appointments", AppointmentViewSet, basename="appointment")
router.register("queue", QueueTicketViewSet, basename="queueticket")

urlpatterns = [path("", include(router.urls))]
