# ObulamuLink — Product Definition

**Version:** 1.0 · **Status:** Phase 1 MVP definition · **Date:** December 2026

ObulamuLink joins the Luganda word *obulamu* (human life, vitality, health)
with the idea of an unbroken connection. It links the everyday patient
(*omuntu wa wansi*) with the right health worker (*musawo*), facility
(*eddwaliro*) and registered medicine (*eddagala*).

## 1. Vision

ObulamuLink is a Uganda-focused, human-centred digital health platform that
connects patients, healthcare workers, facilities and licensed community
pharmacies for outpatient care. It makes outpatient care easier to access and
manage by bringing together patient registration and inclusive identification,
appointment scheduling and live queues, nurse-led triage and vital signs,
electronic health records, doctor consultation and structured notes, lab
orders and results, electronic prescriptions and pharmacy dispensing, medicine
stock and price transparency, SMS/USSD communication, and facility
administration with an immutable audit trail.

**Product principle:** build dependable clinical and administrative workflows
first. AI is an optional assistant, never the authority making clinical
decisions.

### What success should feel like

- A patient can book or check in without unnecessary queues.
- A receptionist can find or register a patient quickly, including someone
  without a NIN.
- A nurse can identify urgent cases and record vital signs efficiently.
- A doctor can review history and complete a consultation without fighting the
  software.
- A pharmacist can verify prescriptions and keep stock information current.
- An administrator can understand facility activity and investigate access
  through audit logs.
- Core work continues during internet interruptions.

## 2. The nine-step patient journey

The product is designed around this end-to-end workflow:

1. **Appointment.** Patient books through web, phone-assisted booking or
   walk-in. Slots must reflect department, clinician roster and capacity.
2. **Reception check-in and consent.** Staff retrieve the booking, verify or
   record identity status, capture explicit consent, and check the patient in.
3. **Triage intake.** Nurse records presenting complaint and vital signs:
   temperature, blood pressure, pulse, SpO₂ and weight.
4. **Urgency review.** The system may suggest Emergency, Priority or Routine.
   The nurse confirms or overrides it, with a documented reason for overrides.
5. **Queue routing.** Patient is assigned a consultation queue token. Waiting
   area displays show token information without exposing unnecessary personal
   data.
6. **History review.** Doctor sees a chronological summary of available
   encounters, conditions, allergies, medicines and results.
7. **Consultation.** Doctor records examination and plan. Voice transcription,
   when introduced, creates a draft only. The doctor edits and signs.
8. **Prescription and tests.** Doctor creates orders and prescription. Safety
   checks are advisory and must be reviewed by a qualified professional.
9. **Dispensing and follow-up.** Pharmacist records dispensing. Patient
   receives appropriate instructions, price information where available, and
   follow-up reminders.

### Identity and emergency rule (non-negotiable)

- Internal UUID is the stable patient identifier.
- NIN is nullable and encrypted, with explicit status: `Unverified`,
  `NIRA-Verified` or `Temporary-ID`.
- Until formal NIRA integration is approved, a typed or scanned NIN **must not**
  be represented as NIRA-verified.
- Generate a temporary facility ID for children, foreigners, undocumented
  people and emergency cases.
- Allow later record linkage to a verified identity through an auditable
  process.
- **Emergency care must never be delayed by missing identification or
  registration.**

## 3. Phases

| Phase | Name | Deliverable | Gate |
|---|---|---|---|
| 0 | Discovery and prototype | Facility visits, workflow maps, pilot MOU, three priority journey prototypes, agreed acceptance tests | Signed pilot MOU and clinical workflow approval |
| **1** | **Production MVP — deterministic core** | Accounts/RBAC/facility config, patient registration + identity status, consent, rosters/slots, booking + queue + SMS, triage vitals, EHR/notes, labs, e-prescriptions, dispensing, admin dashboard + immutable audit, local edge backup/recovery | Staff complete the daily outpatient workflow without paper ledgers; emergency fallback and recovery proven |
| 2 | AI assistants (human-in-the-loop) | Nurse triage recommendations (shadow mode), patient-record-only history summary RAG with source links, doctor voice scribe producing drafts, thermal screening integration with clinical thermometer confirmation | Shadow-mode safety targets, transcription accuracy >90%, clinician validation |
| 3 | Network and pharmacy transparency | Formal NIRA verification after approval, consented HL7 FHIR exchange, prescription safety rule engine, NDA-validated community pharmacy portal with median/min/max prices, hide listings older than seven days | Multi-facility exchange with complete consent and audit |
| 4 | Research and scale | Research-only diagnosis/visual assessment under ethics approval, native mobile apps, multi-district expansion | Ethical approvals, published validation, institutional sustainability |

**Do not make Phase 1 depend on AI, NIRA live verification, nationwide data
exchange or a multi-facility rollout.**

## 4. Role matrix

RBAC is facility-scoped and least-privilege. A user may hold more than one role
only when the facility explicitly authorises it. Sensitive clinical actions
record the acting staff member.

| Role | Main workspace and permitted work |
|---|---|
| **Patient** | Book appointments; view own permitted records and results; manage sharing consent; receive reminders; search medicine availability and prices. |
| **Receptionist** | Search/register patients; record NIN status; assign temporary IDs; capture consent; check patients in; manage waiting queues. |
| **Triage nurse** | Record symptoms and vital signs; review triage recommendations; confirm or override urgency; route patients to departments. |
| **Doctor** | Review patient history; conduct encounters; create and sign notes; order tests; prescribe medicines; review safety alerts. |
| **Pharmacist** | Receive prescriptions; perform dispensing checks; record dispensed batches; manage pharmacy stock and prices; discuss alternatives. |
| **Administrator** | Configure facility, departments, specialties, rosters, accounts and permissions; monitor KPIs; inspect audit trails. |

Role-aware navigation: users only see modules they are authorised to use.
Additional multi-role assignments require an explicit authorisation record
(`UserRole` with `authorised_by` and `authorised_at`).

## 5. MVP scope vs out-of-scope

### In scope (Phase 1)

- Secure login/logout, password reset, session expiry, account deactivation.
- Facility, department, specialty and duty-roster configuration.
- Patient search/register, NIN status tracking, temporary IDs, duplicate
  detection, auditable record linkage.
- Granular consent capture with scope, authorised facilities, signature
  indicator and revocation time.
- Appointment slots, transactional booking preventing double booking,
  check-in, queue tickets and SMS notifications with delivery status.
- Triage intake, vital signs, urgency confirmation/override with reason.
- Structured encounter history, SOAP notes saved as drafts then explicitly
  signed; signed versions preserved for traceable corrections.
- Lab order entry and result recording with verification metadata.
- E-prescription creation, pharmacy handoff, dispensing and inventory updates.
- Medicine listings with formulation/package details, UGX prices and automatic
  staleness after seven days.
- Administrative dashboard, immutable audit trail for actions/access/exports.
- Local facility operation, backups and tested recovery during outages.

### Explicitly out of scope for MVP

- AI triage recommendations, history-summary RAG, voice scribe, thermal
  hardware integration (Phase 2).
- Live NIRA biometric verification, NIRA-Verified status from typed NIN, FHIR
  exchange, prescription safety rule engine as an authority, NDA register
  integration, price portal with district statistics (Phase 3).
- Research diagnosis support, visual assessment, native mobile apps and
  multi-district scale (Phase 4).
- Billing: mentioned in the proposal but not defined as an acceptance
  criterion — treat as out of MVP until explicitly approved.
- Simulated official verification or regulatory approval of any kind.

## 6. Success metrics

Measure a baseline before deployment and compare after the pilot. Never report
a target as achieved until it is measured with an agreed definition and a
documented baseline.

| Outcome measure | Target |
|---|---|
| Average patient waiting time (arrival to consultation room) | **>50% reduction** |
| Missed appointment rate | **>40% reduction** |
| Clinical documentation time per encounter | **>50% reduction once voice scribe is deployed** |
| Duplicate patient record creation | **<1%** |
| Missed urgent triage cases | **zero** |
| Prescription safety warning action rate | **>85% clinician adherence** |
| Staff and patient satisfaction | **>80% net positive** |

## 7. Non-negotiable product experience principles

1. **Patient dignity first:** no patient is denied or delayed emergency care
   because of missing NIN or documentation.
2. **Human clinical authority:** nurses, doctors and pharmacists remain
   responsible for clinical decisions.
3. **Reliable before intelligent:** deterministic workflows function even when
   AI or internet is unavailable.
4. **Consent-led sharing:** records are not automatically visible across
   facilities.
5. **Transparent medicines information:** show source, stock timestamp,
   formulation and price range; hide stale listings.
6. **Designed for local conditions:** low bandwidth, power interruptions, basic
   phones and low-spec computers.
7. **Build small, prove value, then scale:** one outpatient department first.

The immediate production objective is a safe, usable Phase 1 outpatient
system — not the entire long-term platform at once.
