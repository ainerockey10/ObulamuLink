# ObulamuLink — Architecture

**Version:** 1.0 · **Phase 1 MVP ·** December 2026

## 1. Guiding constraints

- Business rules live in the backend; frontend validation is never trusted.
- Core workflows must not depend on AI or continuous cloud access.
- Clinical state changes are transactional; sync and AI work is asynchronous.
- Identifiers are UUIDs; timestamps are consistent and timezone-aware.
- APIs and database migrations are versioned.
- Offline capability is a claim earned only after a full outage test passes.

## 2. System architecture (ASCII)

```text
        Patients (web / assisted phone / walk-in)     Facility staff (tablet/desktop)
                     |                                          |
              Mobile-first React portal            React facility workspaces
              (booking, records, consent)     (registration, triage, consultations,
                     |                          pharmacy, reports, audit)
                     +--------------------+---------------------+
                                          | HTTPS / TLS
                                  API Gateway / reverse proxy
                                 (rate limits, TLS termination)
                                          |
                       +------------------+-------------------+
                       |        Django REST Framework         |
                       |  config/urls.py -> /api/v1/*          |
                       |  apps/{users,facilities,patients,     |
                       |    appointments,clinical,pharmacy,    |
                       |    audit,notifications,sync}          |
                       |  services.py = business rules        |
                       |  audit middleware + record signals    |
                       +---------+-------------------+---------+
                                 |                   |
                    PostgreSQL (transactions)   Redis / Celery
                    UUID PKs, constraints       (retryable side effects:
                    partial unique indexes       SMS jobs, sync jobs)
                                 |
                   Local facility edge mini-server
                   + sync daemon + encrypted backups
                   |                             
                   +-- SyncEvent outbox --+       Participating pharmacies
                   |  (idempotent,        |       (stock/price listings)
                   |   conflict-aware)    |
                   +----------------------+

   ISOLATED / ASYNCHRONOUS (Phase 2+, NOT in the MVP dependency path)
   +---------------------------------------------------------------+
   | AI microservices (separate Python processes):                 |
   |   Triage Assistant | History Summariser (RAG) | Voice Scribe   |
   |  -> return suggestions only; human reviews, edits, signs       |
   |  -> admin kill switch per model; audit model version + override|
   +---------------------------------------------------------------+

   PHASE 3 ONLY (stub): HL7 FHIR JSON adapter /api/v3/interop/
   -> consented exchange with enrolled facilities (UgandaEMR etc.)
```

## 3. Stack

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend | React + Tailwind CSS | Mobile-first patient portal and responsive facility workspaces |
| Backend | Python + Django REST Framework | Auth, RBAC, business rules, REST APIs, admin |
| Database | PostgreSQL | Transactional clinical/operational data, constraints, migrations |
| Cache / jobs | Redis + Celery | Retryable SMS and sync jobs, not in the clinical critical path |
| Field encryption | `cryptography` Fernet | Dedicated key for NIN; HMAC for duplicate-detection hashes |
| Messaging | Africa's Talking SMS/USSD | Reminders, token/result notifications, basic-phone access |
| Edge/offline | Local mini-server + sync daemon | Continue core workflows during internet loss |
| Interoperability | HL7 FHIR JSON APIs | Phase 3 consented exchange only |
| AI services | Independent Python microservices | Phase 2 suggestions, human-in-the-loop |
| Later mobile | React Native | Phase 4 native apps |
| CI/CD | GitHub Actions or equivalent | Lint, tests, security scans, migrations check, rollback |

Settings are split into `config/settings/{base,development,production,testing}.py`.
`manage.py` defaults to development; production is selected via
`DJANGO_SETTINGS_MODULE`.

## 4. Request flow (example: booking → check-in → triage → note → dispensing)

1. **Authenticate.** Token or session auth; DRF resolves the user. RBAC
   permissions and facility scoping (`FacilityScopedViewSet`) bound the data.
2. **Book.** `POST /api/v1/appointments/appointments/` →
   `AppointmentCreateSerializer` → `book_appointment()` in a
   `transaction.atomic` block: `SELECT … FOR UPDATE` on the slot, re-count
   active appointments, insert. A partial unique constraint on
   `(clinician, slot)` where status is active is the DB-level guard against
   double booking. `SMSMessage` is queued separately.
3. **Check in.** `POST /api/v1/appointments/appointments/{id}/check-in/` →
   `check_in_appointment()` sets status and issues a unique-per-day queue token
   atomically. The waiting display shows only the token and display identifier,
   never raw NIN.
4. **Triage.** `POST /api/v1/clinical/encounters/{id}/vitals/` →
   `record_vitals()` stores structured values with units. Urgency confirmation
   (`confirm_triage()`) records suggested category, confirmed category and a
   mandatory reason for overrides. Emergency is never silently downgraded.
5. **Consult.** Draft SOAP notes are saved with `save_soap_draft()`;
   `POST /notes/{id}/sign/` calls `sign_soap_note()`, recording signer and
   timestamp. Corrections create a new version with a parent link; the signed
   original is never mutated.
6. **Prescribe and hand off.** `create_prescription()` requires a reason for a
   safety override; `send-to-pharmacy/` sets the target pharmacy. Safety checks
   are advisory only.
7. **Dispense.** `dispense_prescription()` locks inventory batches, decrements
   quantities with an `F()` expression and records a `Dispensation` atomically.
8. **Audit throughout.** Middleware logs every HTTP access/write/export with
   IP, device, roles and facility context; signals log record-level
   INSERT/UPDATE/DELETE on sensitive entities. Audit rows are append-only.

All of these are enforced server-side; the SPA mirrors the rules only for UX.

## 5. Offline-first / edge design

- An on-premise facility mini-server runs a local database replica and a sync
  daemon. Registration, search, check-in, queue, triage, note entry and
  dispensing continue during internet loss.
- Changes are written to a durable `SyncEvent` outbox. `push_pending_events()`
  uses the event UUID as an idempotency key and retains failed events for safe
  retry; `detect_conflict()` applies a documented policy:
  signed/clinical records require manual review, otherwise the higher version
  wins and equal-version divergence is flagged.
- UI surfaces online/offline and last-sync indicators. Encrypted local storage
  and backups are mandatory.
- Power loss, interrupted sync, server restart, backup restore and paper
  fallback must be tested. **Do not claim offline capability until the full
  outage test passes.** UPS/solar/inverter planning is a deployment
  requirement, not a software feature.

## 6. AI isolation

- AI services run as separate processes and communicate asynchronously. If an
  AI service is slow or down, booking, registration, triage recording,
  consultation and dispensing continue unchanged.
- AI output is advisory: triage suggestions require nurse confirmation,
  history summaries are restricted to the authenticated patient's record with
  source links, and voice scribe output is always an editable draft the doctor
  signs.
- Every AI interaction logs model version, input references, output, human
  action, override reason and timestamp. An administrator kill switch can
  disable each model instantly.
- Before clinical release: benchmark with Ugandan clinical experts, run
  subgroup fairness audits, complete at least 60 days of silent shadow mode,
  audit overrides, and obtain formal release approval. Minimise false negatives
  in triage. Do not use facial-expression analysis for core triage.
- Assess cloud processing and cross-border transfers before sending any patient
  data to an external AI service. **No AI code is in the MVP dependency path.**

## 7. Security boundaries

- Encrypt in transit (TLS) and at rest; field-level encryption for NIN using a
  dedicated key. NIN is never a primary key and is never returned by APIs.
- Facility boundaries are enforced in querysets, not just navigation.
- Least-privilege RBAC with explicit multi-role authorisation; strong password
  validation and session expiry; account deactivation.
- Granular consent with scope, authorised facilities, signature indicator and
  revocation. Records are not automatically visible across facilities.
- Immutable audit for access, edits, exports and admin actions. Exports are
  permission-gated and logged.
- Governance prerequisites: DPIA, PDPO registration, appointed DPO, retention
  and breach procedures, and de-identified data only for approved research.
  Patient data is never sold or monetised.
- Regulatory integrations are conditional: NIRA, NDA, MoH and FHIR exchange
  require formal approval. The product never simulates official verification
  or regulatory approval.

## 8. Environments and CI

| Environment | Purpose | Data | Settings |
|---|---|---|---|
| Development | Local feature work | SQLite or local Postgres | `config.settings.development` |
| Testing | Automated pytest suite | In-memory SQLite, ephemeral NIN key | `config.settings.testing` |
| Staging | Integration, UAT and outage drills | Synthetic/de-identified | `config.settings.production` with staging secrets |
| Production | Pilot facility | Real, encrypted, backed up | `config.settings.production` |

CI checks per pull request: formatting/lint, type or import sanity, `pytest`,
migration drift check, dependency and secret scanning, and a build of the
frontend bundle. Deploys require code review, a tagged release, a documented
migration plan, health checks (API, DB, Celery queue, sync backlog, SMS
delivery, edge storage) and a tested rollback path. Separate dev/staging/prod
credentials and never promote data without de-identification.
