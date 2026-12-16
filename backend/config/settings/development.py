"""Local development settings.

SQLite by default so a developer can run immediately; switch to PostgreSQL by
setting DATABASE_URL. If no NIN key is configured an ephemeral key is generated
and a warning is emitted — never use this in a shared environment because
already-encrypted NINs would become unreadable after a restart.
"""
import warnings

from cryptography.fernet import Fernet

from .base import *  # noqa: F401,F403

DEBUG = True
ALLOWED_HOSTS = env.list(
    "ALLOWED_HOSTS", default=["localhost", "127.0.0.1", "[::1]"]
)
DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": BASE_DIR / "db.sqlite3",
    }
}

if not NIN_ENCRYPTION_KEY:
    NIN_ENCRYPTION_KEY = Fernet.generate_key().decode()
    warnings.warn(
        "NIN_ENCRYPTION_KEY is not set; generated an ephemeral key. "
        "Encrypted NINs will not survive a restart. Set it in .env.",
        RuntimeWarning,
    )

CORS_ALLOW_ALL_ORIGINS = True
EMAIL_BACKEND = "django.core.mail.backends.console.EmailBackend"
# Run Celery tasks inline so local dev needs no Redis broker.
CELERY_TASK_ALWAYS_EAGER = True
CELERY_TASK_EAGER_PROPAGATES = True
