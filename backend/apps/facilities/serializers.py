from rest_framework import serializers

from apps.facilities.models import Department, DutyRoster, Facility, Specialty


class FacilitySerializer(serializers.ModelSerializer):
    class Meta:
        model = Facility
        fields = [
            "id", "name", "code", "district", "address", "phone", "is_active",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


class DepartmentSerializer(serializers.ModelSerializer):
    facility_name = serializers.CharField(source="facility.name", read_only=True)

    class Meta:
        model = Department
        fields = [
            "id", "facility", "facility_name", "name", "code", "is_active",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


class SpecialtySerializer(serializers.ModelSerializer):
    class Meta:
        model = Specialty
        fields = [
            "id", "name", "code", "description", "is_active",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


class DutyRosterSerializer(serializers.ModelSerializer):
    staff_name = serializers.CharField(source="staff.user.full_name", read_only=True)
    specialty_name = serializers.CharField(source="specialty.name", read_only=True)

    class Meta:
        model = DutyRoster
        fields = [
            "id", "facility", "staff", "staff_name", "specialty", "specialty_name",
            "date", "shift_start", "shift_end", "is_active",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def validate(self, attrs):
        start = attrs.get("shift_start")
        end = attrs.get("shift_end")
        if start and end and start >= end:
            raise serializers.ValidationError("shift_end must be after shift_start.")
        return attrs
