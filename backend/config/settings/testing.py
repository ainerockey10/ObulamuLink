"""Fast, isolated settings for pytest."""
from cryptography.fernet import Fernet

from .base import *  # noqa: F401,F403

DEBUG = False
TESTING = True
SECRET_KEY = "test-only-secret"
ALLOWED_HOSTS = ["testserver"]

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": ":memory:",
    }
}

# A fresh valid Fernet key per test process — ciphertext is never persisted.
NIN_ENCRYPTION_KEY = Fernet.generate_key().decode()
NIN_HASH_KEY = "test-only-hmac-secret"
NIRA_LIVE_VERIFICATION_ENABLED = False

PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]
EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
CELERY_TASK_ALWAYS_EAGER = True
CELERY_TASK_EAGER_PROPAGATES = True
CORS_ALLOW_ALL_ORIGINS = True
