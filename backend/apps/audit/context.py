"""Request-scoped context for audit enrichment."""
from contextvars import ContextVar

# Middleware sets this for the duration of each request; services/decorators
# read it to attribute actions to an identified staff member and device.
current_request = ContextVar("obulamu_current_request", default=None)
