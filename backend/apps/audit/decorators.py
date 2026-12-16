"""Decorator for explicitly auditing a service-level action."""
from functools import wraps

from apps.audit.constants import AuditOperation
from apps.audit.services import record_audit


def audit_action(operation, target_entity=None):
    """Wrap a service function and append an audit event on success.

    Example: ``@audit_action(AuditOperation.EXPORT, "patients.Patient")``.
    """

    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            result = func(*args, **kwargs)
            entity = target_entity or getattr(
                getattr(result, "_meta", None), "label", func.__module__
            )
            record_audit(
                target_entity=entity,
                operation=operation,
                target_record_uuid=getattr(result, "pk", None),
                details={"service": func.__qualname__},
            )
            return result

        return wrapper

    return decorator


__all__ = ["audit_action", "AuditOperation"]
