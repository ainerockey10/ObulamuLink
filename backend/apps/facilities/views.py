from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated

from apps.common.viewsets import FacilityScopedViewSet
from apps.facilities.models import Department, DutyRoster, Facility, Specialty
from apps.facilities.serializers import (
    DepartmentSerializer,
    DutyRosterSerializer,
    FacilitySerializer,
    SpecialtySerializer,
)
from apps.users.constants import Role as RoleChoices
from apps.users.permissions import IsAdministrator, require_roles


class FacilityViewSet(viewsets.ModelViewSet):
    """Facility master data. Writes are administrator-only."""

    queryset = Facility.objects.all()
    serializer_class = FacilitySerializer
    search_fields = ["name", "code", "district"]

    def get_permissions(self):
        if self.action in {"create", "update", "partial_update", "destroy"}:
            return [IsAdministrator()]
        return [IsAuthenticated()]


class DepartmentViewSet(FacilityScopedViewSet):
    queryset = Department.objects.select_related("facility")
    serializer_class = DepartmentSerializer
    search_fields = ["name", "code"]
    filterset_fields = ["facility", "is_active"]

    def get_permissions(self):
        if self.action in {"create", "update", "partial_update", "destroy"}:
            return [IsAdministrator()]
        return [IsAuthenticated()]


class SpecialtyViewSet(viewsets.ModelViewSet):
    queryset = Specialty.objects.all()
    serializer_class = SpecialtySerializer
    search_fields = ["name", "code"]
    filterset_fields = ["is_active"]

    def get_permissions(self):
        if self.action in {"create", "update", "partial_update", "destroy"}:
            return [IsAdministrator()]
        return [IsAuthenticated()]


class DutyRosterViewSet(FacilityScopedViewSet):
    queryset = DutyRoster.objects.select_related(
        "staff", "staff__user", "specialty", "facility"
    )
    serializer_class = DutyRosterSerializer
    filterset_fields = ["facility", "staff", "specialty", "date", "is_active"]

    def get_permissions(self):
        if self.action in {"create", "update", "partial_update", "destroy"}:
            return [require_roles(RoleChoices.ADMINISTRATOR)()]
        return [IsAuthenticated()]
