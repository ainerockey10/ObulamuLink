"""Base settings shared by every environment.

Business rules live in app ``services.py`` modules, never in views. This file
only wires infrastructure (apps, middleware, database, DRF, Celery, and the
policy switches that the services read).
"""
from pathlib import Path

import environ

env = environ.Env(
    DEBUG=(bool, False),
    CELERY_TASK_ALWAYS_EAGER=(bool, False),
    NIRA_LIVE_VERIFICATION_ENABLED=(bool, False),
)

# backend/ directory
BASE_DIR = Path(__file__).resolve().parent.parent.parent
environ.Env.read_env(str(BASE_DIR / ".env"))

SECRET_KEY = env("SECRET_KEY", default="unsafe-development-secret-change-me")
DEBUG = env("DEBUG", default=False)
ALLOWED_HOSTS = env.list("ALLOWED_HOSTS", default=[])

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    # Third party
    "rest_framework",
    "rest_framework.authtoken",
    "django_filters",
    "corsheaders",
    # ObulamuLink domain apps
    "apps.users",
    "apps.facilities",
    "apps.patients",
    "apps.appointments",
    "apps.clinical",
    "apps.pharmacy",
    "apps.audit",
    "apps.notifications",
    "apps.interoperability",
    "apps.sync",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    # Audit middleware needs request.user, so it runs after authentication.
    "apps.audit.middleware.AuditMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"
ASGI_APPLICATION = "config.asgi.application"

DATABASES = {
    "default": env.db("DATABASE_URL", default="sqlite:///db.sqlite3"),
}

AUTH_USER_MODEL = "users.User"
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

# Kampala is the operating timezone; timestamps are stored in UTC (USE_TZ).
LANGUAGE_CODE = "en-ug"
TIME_ZONE = "Africa/Kampala"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
MEDIA_URL = "media/"
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "rest_framework.authentication.SessionAuthentication",
        "rest_framework.authentication.TokenAuthentication",
    ],
    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.IsAuthenticated",
    ],
    "DEFAULT_FILTER_BACKENDS": [
        "django_filters.rest_framework.DjangoFilterBackend",
        "rest_framework.filters.SearchFilter",
        "rest_framework.filters.OrderingFilter",
    ],
    "DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    "PAGE_SIZE": 50,
    "DEFAULT_PARSER_CLASSES": [
        "rest_framework.parsers.JSONParser",
        "rest_framework.parsers.FormParser",
        "rest_framework.parsers.MultiPartParser",
    ],
}

# Celery is used for asynchronous, non-critical work (SMS, sync, future AI
# jobs). Clinical transactions never wait on a broker.
CELERY_BROKER_URL = env("CELERY_BROKER_URL", default="redis://localhost:6379/0")
CELERY_RESULT_BACKEND = env("CELERY_RESULT_BACKEND", default="redis://localhost:6379/1")
CELERY_TASK_ALWAYS_EAGER = env.bool("CELERY_TASK_ALWAYS_EAGER", default=False)
CELERY_TASK_EAGER_PROPAGATES = True
CELERY_ACCEPT_CONTENT = ["json"]
CELERY_TASK_SERIALIZER = "json"
CELERY_RESULT_SERIALIZER = "json"
CELERY_TIMEZONE = "Africa/Kampala"

# CORS is configured explicitly per environment (never wildcard in production).
CORS_ALLOWED_ORIGINS = env.list("CORS_ALLOWED_ORIGINS", default=[])
CORS_ALLOW_CREDENTIALS = True

# --- Sensitive identifier policy -------------------------------------------
# Dedicated Fernet key for field-level NIN encryption (REQUIRED in production).
NIN_ENCRYPTION_KEY = env("NIN_ENCRYPTION_KEY", default=None)
# Separate HMAC secret for deterministic NIN duplicate-detection hashes.
NIN_HASH_KEY = env("NIN_HASH_KEY", default="change-me-nin-hmac-secret")

# Regulatory/product switches. NIRA live verification, FHIR exchange and AI
# are deliberately disabled/not wired into the MVP dependency path.
NIRA_LIVE_VERIFICATION_ENABLED = env.bool(
    "NIRA_LIVE_VERIFICATION_ENABLED", default=False
)

# Medicines shown to patients are auto-hidden after this many days.
STALE_LISTING_DAYS = env.int("STALE_LISTING_DAYS", default=7)

# --- Africa's Talking SMS/USSD gateway -------------------------------------
AFRICASTALKING_USERNAME = env("AFRICASTALKING_USERNAME", default="")
AFRICASTALKING_API_KEY = env("AFRICASTALKING_API_KEY", default="")
AFRICASTALKING_SENDER_ID = env("AFRICASTALKING_SENDER_ID", default="OBULAMU")
AFRICASTALKING_BASE_URL = env(
    "AFRICASTALKING_BASE_URL",
    default="https://api.africastalking.com/version1/messaging",
)
SMS_MAX_RETRIES = env.int("SMS_MAX_RETRIES", default=3)
SMS_BASE_BACKOFF_SECONDS = env.float("SMS_BASE_BACKOFF_SECONDS", default=1.0)

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {
        "standard": {"format": "%(asctime)s %(levelname)s %(name)s: %(message)s"},
    },
    "handlers": {
        "console": {
            "class": "logging.StreamHandler",
            "formatter": "standard",
        },
    },
    "root": {"handlers": ["console"], "level": "INFO"},
    "loggers": {
        "apps.audit": {"handlers": ["console"], "level": "INFO", "propagate": False},
        "apps.notifications": {"handlers": ["console"], "level": "INFO", "propagate": False},
        "apps.sync": {"handlers": ["console"], "level": "INFO", "propagate": False},
    },
}
