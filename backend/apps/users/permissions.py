"""DRF permission helpers built on the RBAC service layer."""
from rest_framework.permissions import BasePermission

from apps.users.constants import Role as RoleChoices
from apps.users.services import acting_staff_for_user, user_has_role


def require_roles(*roles):
    """Return a permission class requiring any one of ``roles``."""

    class RolePermission(BasePermission):
        def has_permission(self, request, view):
            return user_has_role(request.user, *roles)

    RolePermission.__name__ = "Require" + "Or".join(str(r).title() for r in roles)
    return RolePermission


class IsAdministrator(BasePermission):
    def has_permission(self, request, view):
        return user_has_role(request.user, RoleChoices.ADMINISTRATOR)


class HasStaffProfile(BasePermission):
    """Clinical write endpoints require an identifiable acting staff member."""

    def has_permission(self, request, view):
        return acting_staff_for_user(request.user) is not None
