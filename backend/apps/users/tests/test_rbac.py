"""RBAC tests: multi-role requires explicit authorisation and facility scope."""
from django.contrib.auth import get_user_model
from django.test import TestCase

from apps.common.exceptions import DomainError
from apps.users.constants import Role as RoleChoices
from apps.users.models import Role
from apps.users.services import (
    authorise_role,
    facilities_for_user,
    revoke_role,
    user_has_role,
)

User = get_user_model()


class RBACTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        from apps.facilities.models import Facility

        cls.facility_a = Facility.objects.create(name="Kampala HC", code="KLA-HC")
        cls.facility_b = Facility.objects.create(name="Jinja HC", code="JIN-HC")
        cls.doctor_role = Role.objects.create(name=RoleChoices.DOCTOR, is_clinical=True)
        cls.nurse_role = Role.objects.create(name=RoleChoices.TRIAGE_NURSE, is_clinical=True)
        cls.admin_role = Role.objects.create(name=RoleChoices.ADMINISTRATOR)

        cls.admin = User.objects.create_superuser(
            email="admin@example.org", password="strong-pass-123", facility=cls.facility_a
        )
        cls.user = User.objects.create_user(
            email="staff@example.org", password="strong-pass-123",
            full_name="Staff One", facility=cls.facility_a,
        )

    def test_role_is_not_held_without_explicit_authorisation(self):
        self.assertFalse(user_has_role(self.user, RoleChoices.DOCTOR))
        authorise_role(self.user, RoleChoices.DOCTOR, authorised_by=self.admin)
        self.assertTrue(user_has_role(self.user, RoleChoices.DOCTOR))
        self.assertFalse(user_has_role(self.user, RoleChoices.TRIAGE_NURSE))

    def test_multiple_roles_require_explicit_authorisation_for_each(self):
        authorise_role(self.user, RoleChoices.DOCTOR, authorised_by=self.admin)
        authorise_role(self.user, RoleChoices.TRIAGE_NURSE, authorised_by=self.admin)
        self.assertEqual(
            {RoleChoices.DOCTOR, RoleChoices.TRIAGE_NURSE},
            set(
                self.user.user_roles.filter(is_active=True).values_list(
                    "role__name", flat=True
                )
            ),
        )

    def test_user_cannot_self_authorise_an_additional_role(self):
        with self.assertRaises(DomainError):
            authorise_role(self.user, RoleChoices.DOCTOR, authorised_by=self.user)

    def test_revoked_role_is_no_longer_held(self):
        authorise_role(self.user, RoleChoices.DOCTOR, authorised_by=self.admin)
        revoke_role(self.user, RoleChoices.DOCTOR)
        self.assertFalse(user_has_role(self.user, RoleChoices.DOCTOR))

    def test_facility_scope_limits_non_admin(self):
        ids = set(facilities_for_user(self.user).values_list("id", flat=True))
        self.assertEqual({self.facility_a.id}, ids)
        self.assertEqual(2, facilities_for_user(self.admin).count())
