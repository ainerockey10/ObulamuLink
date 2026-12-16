from django.db import models


class AuditOperation(models.TextChoices):
    SELECT = "SELECT", "Select / access"
    INSERT = "INSERT", "Insert"
    UPDATE = "UPDATE", "Update"
    DELETE = "DELETE", "Delete"
    EXPORT = "EXPORT", "Export"
    LOGIN = "LOGIN", "Login"
    LOGOUT = "LOGOUT", "Logout"
    PERMISSION_CHANGE = "PERMISSION_CHANGE", "Permission change"
    SYNC = "SYNC", "Edge synchronisation"
