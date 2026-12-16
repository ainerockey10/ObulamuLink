from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.notifications.views import SMSMessageViewSet

router = DefaultRouter()
router.register("sms", SMSMessageViewSet, basename="smsmessage")

urlpatterns = [path("", include(router.urls))]
