"""Single write path for audit events."""
from apps.audit.context import current_request
from apps.audit.constants import AuditOperation
from apps.audit.models import AuditLog
from apps.users.services import acting_staff_for_user, get_user_role_names


def _client_ip(request):
    if request is None:
        return None
    forwarded = request.META.get("HTTP_X_FORWARDED_FOR")
    if forwarded:
        return forwarded.split(",")[0].strip() or None
    return request.META.get("REMOTE_ADDR") or None


def _device(request):
    if request is None:
        return ""
    return (request.META.get("HTTP_USER_AGENT") or "")[:200]


def _enrich(request):
    """Resolve acting staff, roles/facility scope, IP and device."""
    staff = None
    staff_user = None
    authorisation_context = ""
    if request is not None:
        user = getattr(request, "user", None)
        if user is not None and getattr(user, "is_authenticated", False):
            staff_user = user
            staff = acting_staff_for_user(user)
            roles = sorted(get_user_role_names(user))
            facility = getattr(user, "facility", None)
            authorisation_context = (
                f"roles={','.join(roles) or 'none'};"
                f"facility={getattr(facility, 'code', '') or 'none'}"
            )
    return {
        "staff": staff,
        "staff_user": staff_user,
        "ip_address": _client_ip(request),
        "device": _device(request),
        "authorisation_context": authorisation_context,
    }


def record_audit(
    *,
    target_entity,
    operation,
    target_record_uuid=None,
    details=None,
    request=None,
    **overrides,
):
    """Append exactly one immutable audit row.

    ``request`` is optional; when omitted the middleware-populated contextvar
    is used so signals and decorators get the same attribution automatically.
    """
    if operation not in [value for value, _label in AuditOperation.choices]:
        raise ValueError(f"Unknown audit operation: {operation}")
    if request is None:
        request = current_request.get()
    context = _enrich(request)
    context.update({key: value for key, value in overrides.items() if key in context})
    return AuditLog.objects.create(
        target_entity=target_entity,
        target_record_uuid=target_record_uuid,
        operation=operation,
        details=details or {},
        **context,
    )
