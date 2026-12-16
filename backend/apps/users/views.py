from django.contrib.auth import get_user_model
from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated

from apps.common.viewsets import FacilityScopedViewSet
from apps.users.models import Permission, Role, Staff
from apps.users.permissions import IsAdministrator
from apps.users.serializers import (
    PermissionSerializer,
    RoleSerializer,
    StaffSerializer,
    UserCreateSerializer,
    UserSerializer,
)

User = get_user_model()


class UserViewSet(FacilityScopedViewSet):
    queryset = User.objects.select_related("facility").prefetch_related("user_roles__role")
    serializer_class = UserSerializer
    search_fields = ["email", "full_name", "phone"]
    filterset_fields = ["is_active", "facility"]

    def get_serializer_class(self):
        if self.action == "create":
            return UserCreateSerializer
        return UserSerializer

    def get_permissions(self):
        # Only administrators may create/change/accounts; authenticated staff
        # may read users within their facility boundary.
        if self.action in {"create", "update", "partial_update", "destroy"}:
            return [IsAdministrator()]
        return [IsAuthenticated()]


class RoleViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Role.objects.prefetch_related("permissions")
    serializer_class = RoleSerializer
    permission_classes = [IsAuthenticated]
    search_fields = ["name", "description"]


class PermissionViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Permission.objects.all()
    serializer_class = PermissionSerializer
    permission_classes = [IsAdministrator]
    search_fields = ["code", "name"]


class StaffViewSet(FacilityScopedViewSet):
    queryset = Staff.objects.select_related("user", "role", "department", "facility")
    serializer_class = StaffSerializer
    search_fields = ["user__full_name", "user__email", "council_reg_number"]
    filterset_fields = ["active", "role", "facility", "department"]

    def get_permissions(self):
        if self.action in {"create", "update", "partial_update", "destroy"}:
            return [IsAdministrator()]
        return [IsAuthenticated()]
