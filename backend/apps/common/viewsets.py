"""Reusable ViewSet mixins.

Facility scoping is enforced server-side: a non-administrator only ever sees
records belonging to their own facility. The frontend is never trusted to
enforce this boundary.
"""
from rest_framework import viewsets

from apps.users.services import user_has_role
from apps.users.constants import Role as RoleChoices


class FacilityScopedViewSet(viewsets.ModelViewSet):
    """Filter the queryset to the requesting user's facility.

    Set ``facility_field`` on subclasses when the related field is not literally
    named ``facility`` (e.g. ``registered_facility`` on Patient).
    """

    facility_field = "facility"

    def get_queryset(self):
        queryset = super().get_queryset()
        user = self.request.user
        if getattr(user, "is_authenticated", False) and not user_has_role(
            user, RoleChoices.ADMINISTRATOR
        ):
            facility_id = getattr(user, "facility_id", None)
            if facility_id:
                return queryset.filter(**{self.facility_field: facility_id})
            # An authenticated non-admin without a facility sees nothing.
            return queryset.none()
        return queryset
