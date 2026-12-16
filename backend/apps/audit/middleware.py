"""Request-level audit middleware.

Records access (SELECT), writes and exports with the acting user, IP/device
and authorisation context. Record-level INSERT/UPDATE events are additionally
emitted by signals.py; together they give an end-to-end forensic trail.
"""
from apps.audit.constants import AuditOperation
from apps.audit.context import current_request
from apps.audit.services import record_audit

MUTATING_METHODS = {"POST", "PUT", "PATCH", "DELETE"}


def _operation_for(request):
    path = request.path.lower()
    method = request.method.upper()
    if "export" in path:
        return AuditOperation.EXPORT
    if "login" in path or "token" in path:
        return AuditOperation.LOGIN
    if "logout" in path:
        return AuditOperation.LOGOUT
    if "permission" in path or "role" in path:
        return AuditOperation.PERMISSION_CHANGE
    if method == "GET":
        return AuditOperation.SELECT
    if method == "DELETE":
        return AuditOperation.DELETE
    if method in {"POST", "PUT", "PATCH"}:
        return AuditOperation.INSERT if method == "POST" else AuditOperation.UPDATE
    return AuditOperation.SELECT


class AuditMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        token = current_request.set(request)
        try:
            response = self.get_response(request)

            # Do not audit health checks, static assets or the admin static tree.
            path = request.path
            if (
                response.status_code < 500
                and not path.startswith(("/static/", "/media/", "/health"))
            ):
                record_audit(
                    target_entity=f"HTTP:{path}",
                    operation=_operation_for(request),
                    details={
                        "method": request.method,
                        "path": path,
                        "status_code": response.status_code,
                    },
                    request=request,
                )
            return response
        finally:
            current_request.reset(token)
