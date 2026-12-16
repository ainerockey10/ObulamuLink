"""Celery application.

Used only for asynchronous, retryable side effects (SMS delivery, edge sync,
and later AI jobs). Clinical transactions on the edge/mini-server never block
on the broker: if Celery/Redis is down, the clinical workflow still completes
and messages are queued locally via SMSMessage/SyncEvent rows.
"""
import os

from celery import Celery

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.development")

app = Celery("obulamulink")
app.config_from_object("django.conf:settings", namespace="CELERY")
app.autodiscover_tasks()


@app.task(bind=True, ignore_result=True)
def debug_task(self):
    print(f"ObulamuLink Celery request: {self.request!r}")
