from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.users.views import (
    PermissionViewSet,
    RoleViewSet,
    StaffViewSet,
    UserViewSet,
)

router = DefaultRouter()
router.register("accounts", UserViewSet, basename="user")
router.register("roles", RoleViewSet, basename="role")
router.register("permissions", PermissionViewSet, basename="permission")
router.register("staff", StaffViewSet, basename="staff")

urlpatterns = [path("", include(router.urls))]
