from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.notifications.models import SMSMessage
from apps.notifications.serializers import SMSMessageSerializer, SMSSendSerializer
from apps.notifications.services import send_sms
from apps.users.permissions import require_roles
from apps.users.constants import Role as RoleChoices


class SMSMessageViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = SMSMessage.objects.all()
    serializer_class = SMSMessageSerializer
    filterset_fields = ["status", "recipient", "target_entity"]
    search_fields = ["recipient", "message"]

    @action(detail=False, methods=["post"], url_path="send")
    def send(self, request):
        serializer = SMSSendSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        sms = send_sms(**serializer.validated_data)
        return Response(SMSMessageSerializer(sms).data)

    def get_permissions(self):
        if self.action == "send":
            return [require_roles(RoleChoices.RECEPTIONIST, RoleChoices.ADMINISTRATOR)()]
        return [IsAuthenticated()]
