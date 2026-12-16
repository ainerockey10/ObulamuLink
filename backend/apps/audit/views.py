from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated

from apps.audit.models import AuditLog
from apps.audit.serializers import AuditLogSerializer
from apps.users.permissions import IsAdministrator, require_roles
from apps.users.constants import Role as RoleChoices


class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    """Read-only, append-only. No create/update/destroy routes exist."""

    queryset = AuditLog.objects.select_related("staff", "staff__user", "staff_user")
    serializer_class = AuditLogSerializer
    filterset_fields = ["operation", "staff", "staff_user", "target_entity"]
    search_fields = ["target_entity", "authorisation_context", "device"]

    def get_permissions(self):
        return [require_roles(RoleChoices.ADMINISTRATOR)()]
