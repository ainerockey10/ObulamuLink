"""RBAC and facility-boundary business rules."""
from django.db import transaction

from apps.users.constants import Role as RoleChoices
from apps.users.models import Role, Staff, UserRole  # noqa: F401
from apps.common.exceptions import DomainError


def user_has_role(user, *roles):
    """Return True if the user is a superuser or holds an *active, explicitly
    authorised* one of ``roles``.

    Anonymous/inactive users never pass. Simply attaching a Role object is not
    enough: an active UserRole with ``is_active=True`` must exist.
    """
    if user is None or not getattr(user, "is_authenticated", False):
        return False
    if not getattr(user, "is_active", False):
        return False
    if user.is_superuser:
        return True
    if not roles:
        return False
    return UserRole.objects.filter(
        user=user,
        is_active=True,
        role__name__in=[str(r) for r in roles],
    ).exists()


def get_user_role_names(user):
    """All active, explicitly authorised role names for a user."""
    if user is None or not getattr(user, "is_authenticated", False):
        return set()
    if user.is_superuser:
        return {r.value for r in RoleChoices}
    return set(
        UserRole.objects.filter(user=user, is_active=True).values_list(
            "role__name", flat=True
        )
    )


@transaction.atomic
def authorise_role(user, role_name, authorised_by=None):
    """Grant an additional role. Requires an authorising administrator.

    This is the ONLY legitimate way for a user to hold more than one role.
    """
    role = Role.objects.get(name=role_name)
    if user.pk == getattr(authorised_by, "pk", None) and not (
        authorised_by and authorised_by.is_superuser
    ):
        raise DomainError("A user may not self-authorise an additional role.")
    user_role, _created = UserRole.objects.update_or_create(
        user=user,
        role=role,
        defaults={
            "authorised_by": authorised_by,
            "is_active": True,
        },
    )
    return user_role


@transaction.atomic
def revoke_role(user, role_name):
    """Deactivate (never hard-delete) a role authorisation."""
    UserRole.objects.filter(user=user, role__name=role_name).update(is_active=False)


def facilities_for_user(user):
    """Facilities a user may access (administrators see all)."""
    from apps.facilities.models import Facility

    if user.is_superuser or user_has_role(user, RoleChoices.ADMINISTRATOR):
        return Facility.objects.all()
    facility_id = getattr(user, "facility_id", None)
    if not facility_id:
        return Facility.objects.none()
    return Facility.objects.filter(pk=facility_id)


def acting_staff_for_user(user):
    """Return the Staff profile that must be recorded on clinical actions."""
    if user is None or not getattr(user, "is_authenticated", False):
        return None
    return (
        Staff.objects.select_related("role")
        .filter(user=user, active=True)
        .first()
    )
