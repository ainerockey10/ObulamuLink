from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.sync.models import SyncEvent
from apps.sync.serializers import SyncEventSerializer
from apps.sync.services import pull_events, push_pending_events
from apps.users.constants import Role as RoleChoices
from apps.users.permissions import require_roles


class SyncEventViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = SyncEvent.objects.select_related("source_facility")
    serializer_class = SyncEventSerializer
    filterset_fields = ["status", "event_type", "entity", "source_facility"]

    def get_permissions(self):
        return [require_roles(RoleChoices.ADMINISTRATOR)()]

    @action(detail=False, methods=["post"], url_path="push")
    def push(self, request):
        # A real deployment injects an HTTP client that uses the event UUID as
        # an idempotency key. Until then, no external call is made.
        class NoOpClient:
            def push(self, event):
                return None

        return Response(push_pending_events(NoOpClient()))

    @action(detail=False, methods=["get"], url_path="pull")
    def pull(self, request):
        return Response({"events": pull_events(since=request.query_params.get("since"))})
