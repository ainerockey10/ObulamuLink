"""Production settings.

Fails loudly if the required secrets are missing. PostgreSQL, HTTPS-only
cookies, HSTS and an explicit CORS allow-list are mandatory.
"""
from .base import *  # noqa: F401,F403

DEBUG = False
ALLOWED_HOSTS = env.list("ALLOWED_HOSTS", default=[])
SECRET_KEY = env("SECRET_KEY")
NIN_ENCRYPTION_KEY = env("NIN_ENCRYPTION_KEY")
NIN_HASH_KEY = env("NIN_HASH_KEY")
DATABASES = {"default": env.db("DATABASE_URL")}

# Transport / cookie security
SECURE_SSL_REDIRECT = True
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SESSION_COOKIE_HTTPONLY = True
CSRF_COOKIE_HTTPONLY = True
SECURE_HSTS_SECONDS = 31_536_000
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = True
X_FRAME_OPTIONS = "DENY"
SECURE_CONTENT_TYPE_NOSNIFF = True

# CORS is an explicit allow-list in production.
CORS_ALLOW_ALL_ORIGINS = False
CORS_ALLOWED_ORIGINS = env.list("CORS_ALLOWED_ORIGINS", default=[])

CELERY_TASK_ALWAYS_EAGER = False
