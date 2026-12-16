# ObulamuLink Backend

Django REST Framework service for the **Phase 1 MVP** of ObulamuLink, a
Uganda-focused outpatient digital health platform.

This backend owns all business rules. The React frontend never enforces
identity, booking, consent, triage, signing, dispensing or audit rules by
itself.

## Scope

**In the MVP:** accounts and facility-scoped RBAC, facility/department/
specialty/roster configuration, patient registration with inclusive identity
status, granular consent, appointment slots and transactional booking, queue
tickets, triage vitals, structured SOAP notes with explicit signing, lab
orders/results, e-prescriptions and pharmacy handoff/dispensing, medicine
listings with 7-day staleness, immutable audit, SMS adapter, and an edge sync
outbox.

**Explicitly out of the MVP dependency path:** AI assistants (triage, history
summary RAG, voice scribe), live NIRA verification, HL7 FHIR exchange, NDA
register access, prescription safety rules as an authority, and billing. The
`apps/interoperability` app is a clearly marked Phase 3 stub; nothing in the
MVP imports it at runtime.

> **Identity rule:** a typed or scanned NIN is always `Unverified` until formal
> NIRA verification is approved and enabled. Internal UUIDs are the stable
> patient identifier. Children, foreigners, undocumented people and emergency
> cases get a `Temporary-ID` immediately — emergency care is never delayed by
> missing identification.

## Layout

```text
backend/
  config/                 # settings/{base,development,production,testing}, urls, wsgi, asgi, celery
  apps/
    common/               # UUID+timestamp base model, shared viewsets, domain exceptions
    users/                # custom User, Role, Permission, Staff, explicit multi-role authorisation
    facilities/           # Facility, Department, Specialty, DutyRoster
    patients/             # Patient (encrypted NIN), Consent, identity/consent services
    appointments/         # AppointmentSlot, Appointment, QueueTicket, booking service
    clinical/             # Encounter, VitalSigns, SOAPNote, LabOrder, LabResult
    pharmacy/             # Prescription, Medicine, MedicineListing, InventoryBatch, Dispensation
    audit/                # immutable AuditLog, middleware, signals, decorators
    notifications/        # SMSMessage, Africa's Talking adapter with bounded retry
    interoperability/     # Phase 3 FHIR stubs (not in MVP path)
    sync/                 # SyncEvent outbox, idempotent/conflict-aware stubs
  manage.py
  pytest.ini
  .env.example
  requirements.txt
```

Every app has `models.py`, `serializers.py`, `views.py` (ViewSets), `urls.py`,
`services.py` (business logic) and `tests/`.

## Setup

Python 3.11+ and PostgreSQL 14+ are recommended. SQLite works for local
development.

```powershell
# 1. Create and activate a virtual environment
python -m venv .venv
.\.venv\Scripts\Activate.ps1          # Windows
# source .venv/bin/activate           # macOS/Linux

# 2. Install dependencies
pip install -r requirements.txt

# 3. Configure environment
Copy-Item .env.example .env           # then edit values (see below)

# 4. Migrate and create an administrator
python manage.py migrate
python manage.py createsuperuser

# 5. Run the development server
python manage.py runserver

# 6. Run tests
pytest
# or: python manage.py test
```

Set `DJANGO_SETTINGS_MODULE=config.settings.production` for deployments;
`manage.py` defaults to `config.settings.development`. `pytest.ini` selects
`config.settings.testing`.

## Environment variables

| Variable | Purpose | Example / default |
|---|---|---|
| `SECRET_KEY` | Django signing key | **required in production** |
| `DEBUG` | Debug mode | `false` |
| `ALLOWED_HOSTS` | Comma-separated hosts | `localhost,127.0.0.1` |
| `DJANGO_SETTINGS_MODULE` | Settings module | `config.settings.development` |
| `DATABASE_URL` | SQLAlchemy-style DB URL | `sqlite:///db.sqlite3` or `postgres://…` |
| `CORS_ALLOWED_ORIGINS` | React origins | `http://localhost:5173` |
| `NIN_ENCRYPTION_KEY` | **Dedicated Fernet key for NIN field encryption** | **required in production** |
| `NIN_HASH_KEY` | HMAC secret for NIN duplicate-detection hashes | **required in production** |
| `NIRA_LIVE_VERIFICATION_ENABLED` | Must stay false until NIRA approval | `false` |
| `STALE_LISTING_DAYS` | Auto-hide medicine listings after N days | `7` |
| `CELERY_BROKER_URL` | Redis broker | `redis://localhost:6379/0` |
| `CELERY_RESULT_BACKEND` | Redis result store | `redis://localhost:6379/1` |
| `CELERY_TASK_ALWAYS_EAGER` | Run tasks inline locally | `true` in dev, `false` in prod |
| `AFRICASTALKING_USERNAME` | SMS gateway username | blank = dry-run |
| `AFRICASTALKING_API_KEY` | SMS gateway API key | blank = dry-run |
| `AFRICASTALKING_SENDER_ID` | SMS sender ID | `OBULAMU` |
| `SMS_MAX_RETRIES` | Bounded retry count | `3` |
| `SMS_BASE_BACKOFF_SECONDS` | Exponential backoff base | `1.0` |

### NIN encryption

NIN uses **field-level Fernet encryption with a dedicated key**
(`NIN_ENCRYPTION_KEY`), separate from `SECRET_KEY` and from the HMAC key used
for duplicate detection. Generate one with:

```powershell
python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
```

Store it in a secret manager and back it up securely. Losing it makes existing
NINs unreadable. In development, an ephemeral key is generated with a warning
if the variable is unset. Fernet encryption is randomised, so exact SQL
lookups on plaintext NIN are impossible by design — `Patient.nin_hash` (HMAC)
is used for duplicate detection instead. Raw NIN is never returned by any API
serializer.

## API map (versioned)

- `/api/v1/auth/token/` — obtain auth token
- `/api/v1/users/` — accounts, roles, permissions, staff
- `/api/v1/facilities/` — facilities, departments, specialties, duty rosters
- `/api/v1/patients/` — patients (register/search), consents (revoke)
- `/api/v1/appointments/` — slots, appointments (check-in/cancel), queue (call-next)
- `/api/v1/clinical/` — encounters (+vitals), notes (sign/correct), lab orders/results
- `/api/v1/pharmacy/` — pharmacies, medicines, prescriptions (send/dispense), listings, inventory, dispensations
- `/api/v1/audit/` — read-only immutable audit logs
- `/api/v1/notifications/` — SMS messages and send action
- `/api/v1/sync/` — sync outbox (admin only)
- `/api/v3/interop/` — **Phase 3 placeholder only**

## Engineering conventions

- UUID primary keys and `created_at`/`updated_at` on every entity.
- Business rules in `services.py`; views only parse input and delegate.
- Transactions for registration linkage, appointment booking, prescription
  status changes and dispensing (`transaction.atomic` + row locks).
- Facility scoping enforced server-side; a user with more than one role must
  have an explicit, active `UserRole` authorisation.
- Audit is append-only: instance/queryset updates and deletes raise
  `ImmutableRecordError`.
- Outbox events are idempotent by UUID and conflict-aware. **Offline
  capability is not claimed until the full outage test passes.**

## Testing expectations

`pytest` runs the full suite. Key tests cover the identity status rule and NIN
encryption, double-booking prevention, audit immutability, 7-day listing
staleness, explicit note signing with preserved versions, SMS retry, RBAC
authorisation, and sync idempotency. Production readiness additionally needs
permission tests for every role, recovery drills (power loss, interrupted
sync, restart, restore, paper fallback) and clinical scenario sign-off — see
`../docs/MVP_ACCEPTANCE.md`.
