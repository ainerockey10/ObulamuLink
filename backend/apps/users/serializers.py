from django.contrib.auth import get_user_model
from rest_framework import serializers

from apps.users.models import Permission, Role, Staff, UserRole

User = get_user_model()


class PermissionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Permission
        fields = ["id", "code", "name", "description", "created_at", "updated_at"]
        read_only_fields = ["id", "created_at", "updated_at"]


class RoleSerializer(serializers.ModelSerializer):
    permissions = PermissionSerializer(many=True, read_only=True)

    class Meta:
        model = Role
        fields = [
            "id", "name", "description", "is_clinical", "permissions",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


class UserRoleSerializer(serializers.ModelSerializer):
    role_name = serializers.CharField(source="role.name", read_only=True)

    class Meta:
        model = UserRole
        fields = [
            "id", "role", "role_name", "authorised_by", "authorised_at",
            "is_active", "created_at",
        ]
        read_only_fields = ["id", "authorised_by", "authorised_at", "created_at"]


class UserSerializer(serializers.ModelSerializer):
    roles = UserRoleSerializer(many=True, read_only=True)
    facility_name = serializers.CharField(source="facility.name", read_only=True)

    class Meta:
        model = User
        fields = [
            "id", "email", "full_name", "phone", "facility", "facility_name",
            "roles", "is_active", "is_staff", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at", "is_staff"]


class UserCreateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=10)

    class Meta:
        model = User
        fields = [
            "id", "email", "full_name", "phone", "facility", "password",
            "is_active",
        ]
        read_only_fields = ["id"]

    def create(self, validated_data):
        password = validated_data.pop("password")
        return User.objects.create_user(password=password, **validated_data)


class StaffSerializer(serializers.ModelSerializer):
    user_email = serializers.EmailField(source="user.email", read_only=True)
    facility_name = serializers.CharField(source="facility.name", read_only=True)
    role_name = serializers.CharField(source="role.name", read_only=True)

    class Meta:
        model = Staff
        fields = [
            "id", "user", "user_email", "council_reg_number", "role", "role_name",
            "department", "facility", "facility_name", "active",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]
