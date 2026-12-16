from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.appointments.models import Appointment, AppointmentSlot, QueueTicket
from apps.appointments.serializers import (
    AppointmentCreateSerializer,
    AppointmentSerializer,
    AppointmentSlotSerializer,
    QueueTicketSerializer,
)
from apps.appointments.services import (
    call_next_ticket,
    cancel_appointment,
    check_in_appointment,
    complete_ticket,
)
from apps.common.exceptions import DomainError
from apps.common.viewsets import FacilityScopedViewSet
from apps.users.constants import Role as RoleChoices
from apps.users.permissions import IsAdministrator, require_roles
from apps.users.services import acting_staff_for_user


class AppointmentSlotViewSet(FacilityScopedViewSet):
    queryset = AppointmentSlot.objects.select_related(
        "facility", "specialty", "clinician", "clinician__user"
    )
    serializer_class = AppointmentSlotSerializer
    filterset_fields = ["facility", "specialty", "clinician", "is_active"]

    def get_permissions(self):
        if self.action in {"create", "update", "partial_update", "destroy"}:
            return [require_roles(RoleChoices.ADMINISTRATOR, RoleChoices.DOCTOR)()]
        return [IsAuthenticated()]


class AppointmentViewSet(FacilityScopedViewSet):
    queryset = Appointment.objects.select_related(
        "patient", "clinician", "specialty", "slot", "slot__facility"
    )
    serializer_class = AppointmentSerializer
    facility_field = "slot__facility"
    filterset_fields = ["status", "sms_status", "clinician", "specialty", "slot"]

    def get_serializer_class(self):
        if self.action == "create":
            return AppointmentCreateSerializer
        return AppointmentSerializer

    def get_permissions(self):
        if self.action == "create":
            return [
                require_roles(
                    RoleChoices.PATIENT,
                    RoleChoices.RECEPTIONIST,
                    RoleChoices.DOCTOR,
                    RoleChoices.ADMINISTRATOR,
                )()
            ]
        return [IsAuthenticated()]

    @action(detail=True, methods=["post"], url_path="check-in")
    def check_in(self, request, pk=None):
        appointment = self.get_object()
        staff = acting_staff_for_user(request.user)
        department_id = request.data.get("department")
        department = None
        if department_id:
            from apps.facilities.models import Department

            department = Department.objects.filter(pk=department_id).first()
        try:
            appointment, ticket = check_in_appointment(
                appointment, staff=staff, department=department
            )
        except DomainError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_409_CONFLICT)
        return Response(
            {
                "appointment": AppointmentSerializer(appointment).data,
                "ticket": QueueTicketSerializer(ticket).data,
            }
        )

    @action(detail=True, methods=["post"], url_path="cancel")
    def cancel(self, request, pk=None):
        appointment = self.get_object()
        try:
            cancel_appointment(appointment, staff=acting_staff_for_user(request.user))
        except DomainError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_409_CONFLICT)
        return Response(AppointmentSerializer(appointment).data)


class QueueTicketViewSet(FacilityScopedViewSet):
    queryset = QueueTicket.objects.select_related(
        "patient", "facility", "appointment", "department"
    )
    serializer_class = QueueTicketSerializer
    filterset_fields = ["facility", "status", "department"]

    @action(detail=False, methods=["post"], url_path="call-next")
    def call_next(self, request):
        facility_id = request.data.get("facility")
        if not facility_id:
            facility_id = getattr(request.user, "facility_id", None)
        if not facility_id:
            return Response(
                {"detail": "A facility is required."}, status=status.HTTP_400_BAD_REQUEST
            )
        from apps.facilities.models import Facility

        facility = Facility.objects.filter(pk=facility_id).first()
        if facility is None:
            return Response(
                {"detail": "Unknown facility."}, status=status.HTTP_400_BAD_REQUEST
            )
        ticket = call_next_ticket(
            facility=facility, staff=acting_staff_for_user(request.user)
        )
        if ticket is None:
            return Response({"detail": "No patients are waiting."}, status=status.HTTP_404_NOT_FOUND)
        return Response(QueueTicketSerializer(ticket).data)

    @action(detail=True, methods=["post"], url_path="complete")
    def complete(self, request, pk=None):
        return Response(QueueTicketSerializer(complete_ticket(self.get_object())).data)
