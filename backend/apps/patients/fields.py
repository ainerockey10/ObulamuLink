"""Field-level encryption for sensitive national identifiers.

NIN is stored as Fernet ciphertext using a DEDICATED key (NIN_ENCRYPTION_KEY),
never as a primary key. Fernet encryption is randomised, so exact SQL lookups
on the plaintext value are impossible by design; duplicate detection uses a
separate keyed HMAC (``Patient.nin_hash``) computed in services.py.
"""
from django.conf import settings
from django.core.exceptions import ImproperlyConfigured
from django.db import models
from cryptography.fernet import Fernet, InvalidToken


class EncryptedCharField(models.TextField):
    """Text field transparently encrypted at rest and decrypted on read."""

    description = "Fernet-encrypted text (field-level encryption)"

    def _fernet(self):
        key = getattr(settings, "NIN_ENCRYPTION_KEY", None)
        if not key:
            raise ImproperlyConfigured(
                "NIN_ENCRYPTION_KEY must be configured to store or read NIN."
            )
        if isinstance(key, str):
            key = key.encode("utf-8")
        return Fernet(key)

    def get_prep_value(self, value):
        value = super().get_prep_value(value)
        if value is None or value == "":
            return value
        return self._fernet().encrypt(str(value).encode("utf-8")).decode("ascii")

    def from_db_value(self, value, expression, connection):
        if value is None or value == "":
            return value
        try:
            return self._fernet().decrypt(value.encode("ascii")).decode("utf-8")
        except (InvalidToken, ValueError, TypeError):
            # If the key has rotated, preserve the ciphertext rather than
            # silently dropping data; a recovery job can re-encrypt it.
            return value

    def to_python(self, value):
        # Encryption/decryption happens at the DB boundary, not here.
        return value
