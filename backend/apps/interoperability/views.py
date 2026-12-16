"""No Phase 1 endpoints are exposed by this app.

The URL prefix /api/v3/interop/ is reserved for Phase 3 and currently serves
an explicit placeholder response only.
"""
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView


class Phase3PlaceholderView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(
            {
                "detail": (
                    "HL7 FHIR exchange is a Phase 3 capability and is not "
                    "available in the Phase 1 MVP."
                )
            }
        )
