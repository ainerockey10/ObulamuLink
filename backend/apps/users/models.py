"""Accounts, roles and explicit multi-role authorisations."""
import uuid

from django.contrib.auth.models import AbstractBaseUser, PermissionsMixin
from django.db import models

from apps.common.models import TimeStampedUUIDModel
from apps.users.constants import PermissionCode, Role as RoleChoices
from apps.users.managers import UserManager


class Permission(TimeStampedUUIDModel):
    """A fine-grained capability that can be attached to a Role."""

    code = models.CharField(max_length=64, choices=PermissionCode.choices, unique=True)
    name = models.CharField(max_length=128)
    description = models.TextField(blank=True)

    def __str__(self):
        return self.code


class Role(TimeStampedUUIDModel):
    """One of the six product roles (see constants.Role)."""

    name = models.CharField(max_length=32, choices=RoleChoices.choices, unique=True)
    description = models.TextField(blank=True)
    is_clinical = models.BooleanField(default=False)
    permissions = models.ManyToManyField(
        Permission, related_name="roles", blank=True
    )

    def __str__(self):
        return self.get_name_display()


class User(AbstractBaseUser, PermissionsMixin):
    """Email-based account with a facility boundary and zero or more roles."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(unique=True)
    full_name = models.CharField(max_length=150)
    phone = models.CharField(max_length=20, blank=True)
    facility = models.ForeignKey(
        "facilities.Facility",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="users",
    )
    roles = models.ManyToManyField(
        Role, through="UserRole", related_name="users", blank=True
    )
    is_staff = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["full_name"]

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.email


class UserRole(TimeStampedUUIDModel):
    """Explicit authorisation of a role for a user.

    Holding more than one role is only legitimate when a corresponding row
    exists and ``is_active`` is True. ``authorised_by`` records who granted it.
    """

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="user_roles")
    role = models.ForeignKey(Role, on_delete=models.CASCADE, related_name="user_roles")
    authorised_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="roles_granted",
    )
    authorised_at = models.DateTimeField(auto_now_add=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user", "role"], name="unique_active_user_role"
            )
        ]

    def __str__(self):
        return f"{self.user.email} -> {self.role.name}"


class Staff(TimeStampedUUIDModel):
    """Staff profile: one per working account, with council registration."""

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="staff_profile")
    council_reg_number = models.CharField(max_length=64, blank=True)
    role = models.ForeignKey(
        Role, on_delete=models.PROTECT, related_name="staff_members"
    )
    department = models.ForeignKey(
        "facilities.Department",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="staff",
    )
    facility = models.ForeignKey(
        "facilities.Facility",
        on_delete=models.PROTECT,
        related_name="staff",
    )
    active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.user.full_name} ({self.role.name})"
