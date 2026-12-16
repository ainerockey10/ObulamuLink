# ObulamuLink — Production Build Blueprint
**Version:** 1.0  
**Based on:** *ObulamuLink Project Proposal and Build Guide* (December 2026)  
**Purpose:** Practical product, UX, architecture, and delivery guide for the engineering team.

---

## 1. Product vision

ObulamuLink is a Uganda-focused, human-centred digital health platform connecting patients, healthcare workers, facilities, and licensed community pharmacies.

It should make outpatient care easier to access and manage by bringing together:

1. Patient registration and inclusive identification.
2. Appointment scheduling and live queue management.
3. Nurse-led triage and vital-sign capture.
4. Electronic health records (EHR) and encounter history.
5. Doctor consultation and structured clinical notes.
6. Electronic prescriptions and pharmacy dispensing.
7. Medicine stock and price transparency.
8. SMS/USSD communication and reminders.
9. Facility administration, reporting, and audit trails.

**Product principle:** Build dependable clinical and administrative workflows first. AI is an optional assistant, never the authority making clinical decisions.

### What success should feel like

- A patient can book or check in without unnecessary queues.
- A receptionist can find or register a patient quickly, including someone without a NIN.
- A nurse can identify urgent cases and record vital signs efficiently.
- A doctor can review history and complete a consultation without fighting the software.
- A pharmacist can verify prescriptions and keep stock information current.
- An administrator can understand facility activity and investigate access through audit logs.
- Core work continues during internet interruptions.

---

## 2. Scope: build in the correct order

### Phase 0 — Discovery and prototype (2–3 months in proposal)

Do this before production coding:

- Visit 2–3 facilities and map actual outpatient workflows.
- Select one pilot facility and one outpatient department.
- Secure a signed pilot MOU and clinical workflow approval.
- Review existing EMR/billing systems and integration requirements.
- Confirm the clinical lead, project lead, and data protection lead.
- Engage relevant authorities and advisers on NIRA, MoH, NDA, PDPO, and research requirements.
- Prototype and test the three priority journeys: patient booking, reception/triage, and doctor consultation.
- Agree on MVP acceptance tests before implementation.

### Phase 1 — Production MVP: deterministic core

Build only what is needed to run the outpatient workflow reliably:

- User accounts, roles, permissions, and facility configuration.
- Patient search and registration.
- NIN status tracking and temporary patient IDs.
- Granular patient consent capture.
- Clinician specialties, duty rosters, and appointment slots.
- Appointment booking, check-in, queue tickets, and SMS notifications.
- Triage intake and vital-sign recording.
- Basic EHR with visit history and structured clinical notes.
- Lab order entry and result recording.
- Electronic prescription creation and pharmacy handoff.
- Basic pharmacy dispensing workflow.
- Administrative dashboard and immutable audit trail.
- Local facility operation, backups, and tested recovery during outages.

**Do not make Phase 1 depend on AI, NIRA live verification, nationwide data exchange, or a multi-facility rollout.**

### Phase 2 — AI assistants (after the core is stable)

- Nurse-facing triage recommendations, initially in silent/shadow mode.
- Patient-record-only history summarisation with source links.
- Doctor voice scribe producing draft SOAP notes.
- Hardware integration for preliminary thermal screening, with clinical thermometer confirmation when readings are abnormal or doubtful.

All outputs require qualified staff review. Clinicians must be able to edit, reject, or override suggestions.

### Phase 3 — Network and pharmacy transparency

- Formal NIRA biometric verification integration after approval.
- Consented HL7 FHIR exchange between participating facilities.
- Prescription safety rule engine.
- Community pharmacy portal with NDA-validated medicine listings.
- Timestamped stock and price reporting; hide listings older than seven days.
- District-level median, minimum, and maximum price display.
- Generic alternatives and patient reporting tools.
- SMS/USSD access where supported.

### Phase 4 — Research and scale

- Research-only diagnosis support and visual assessment, subject to ethics approval and specialist oversight.
- Native mobile applications.
- Multi-district expansion only after pilot evidence, clinical validation, and operational readiness.

---

## 3. Users, roles, and permissions

Use role-based access control (RBAC), with facility scope and least-privilege permissions.

| Role | Main workspace and permitted work |
|---|---|
| Patient | Book appointments; view own permitted records and results; manage sharing consent; receive reminders; search medicine availability and prices. |
| Receptionist | Search/register patients; record NIN status; assign temporary IDs; capture consent; check patients in; manage waiting queues. |
| Triage nurse | Record symptoms and vital signs; review triage recommendations; confirm or override urgency; route patients to departments. |
| Doctor | Review patient history; conduct encounters; create and sign notes; order tests; prescribe medicines; review safety alerts. |
| Pharmacist | Receive prescriptions; perform dispensing checks; record dispensed batches; manage pharmacy stock and prices; discuss alternatives. |
| Administrator | Configure facility, departments, specialties, rosters, accounts, and permissions; monitor KPIs; inspect audit trails. |

**Important:** A user may hold more than one role only when the facility explicitly authorises it. Sensitive clinical actions must record the acting staff member.

---

## 4. End-to-end patient journey

Design the product around this nine-step workflow:

1. **Appointment:** Patient books through web, phone-assisted booking, or walk-in. Slots must reflect department, clinician roster, and capacity.
2. **Reception:** Staff retrieve the booking, verify or record identity status, capture consent, and check the patient in.
3. **Triage intake:** Nurse records presenting complaint and vital signs: temperature, blood pressure, pulse, SpO₂, and weight.
4. **Urgency review:** System may suggest Emergency, Priority, or Routine. The nurse confirms or overrides it.
5. **Queue routing:** Patient is assigned a consultation queue/token. Waiting-area displays show token information without exposing unnecessary personal data.
6. **History review:** Doctor sees a chronological summary of available encounters, conditions, allergies, medicines, and results.
7. **Consultation:** Doctor records examination and plan. Voice transcription, when introduced, creates a draft only. Doctor edits and signs.
8. **Prescription and tests:** Doctor creates orders and prescription. Safety checks are advisory and must be reviewed by a qualified professional.
9. **Dispensing and follow-up:** Pharmacist records dispensing. Patient receives appropriate instructions, price information where available, and follow-up reminders.

### Identity and emergency rule

- Use an internal UUID as the stable patient identifier.
- Store NIN as nullable and encrypted, with explicit status: `Unverified`, `NIRA-Verified`, or `Temporary-ID`.
- Until formal NIRA integration is approved, typed/scanned NIN must not be represented as NIRA-verified.
- Generate a temporary facility ID for children, foreigners, undocumented people, and emergency cases.
- Allow later record linkage to a verified identity with an auditable process.
- **Emergency care must never be delayed by missing identification or registration.**

---

## 5. UX and visual design system

The interface should feel calm, trustworthy, modern, and distinctly appropriate for a clinical environment. Avoid clutter, decorative gradients everywhere, tiny text, and overly dense dashboards.

### Suggested colour palette

Use these as initial design tokens; validate contrast and usability with actual clinical staff and patients.

| Token | HEX | Use |
|---|---|---|
| Primary teal | `#087F8C` | Main actions, active navigation, links |
| Deep teal | `#075B63` | Headers, strong emphasis |
| Healthcare green | `#15966A` | Confirmed/success states |
| Soft mint | `#E8F5F1` | Subtle panels and backgrounds |
| Warm amber | `#F2B544` | Caution and attention states |
| Emergency red | `#C93636` | Emergency/high-risk alerts only |
| Main background | `#F5F8FA` | App canvas |
| Surface white | `#FFFFFF` | Cards, forms, tables |
| Main text | `#172B36` | Headings and body text |
| Secondary text | `#61727D` | Hints and metadata |
| Border | `#DCE5E9` | Dividers and input outlines |

**Colour rules**
- Do not communicate urgency by colour alone; always show a text label and, where useful, an icon.
- Reserve red for emergency/high-risk states, not ordinary buttons.
- Use high-contrast text and visible keyboard focus.
- Validate WCAG contrast, especially for small text and status badges.
- Keep the same meaning for each colour throughout the application.

### Typography and components

- Use **Inter** or **Roboto**; choose one and use it consistently.
- Page title: 24–28 px; section heading: 18–20 px; body: 14–16 px; supporting text: at least 12–13 px.
- Use generous spacing, clear labels, large touch targets, and short forms.
- Prefer tables for operational lists and cards for summaries.
- Use clear status chips: Booked, Checked-in, Waiting, In consultation, Completed, Cancelled, No-show.
- Provide loading, empty, success, validation, offline, and error states for every major workflow.
- Design mobile-first for patients and responsive tablet/desktop workspaces for facility staff.
- Keep critical actions visible and avoid hiding frequent tasks inside menus.

### Application navigation

**Patient portal**
- Home
- Book an appointment
- My appointments
- My health records
- Lab results
- Medicines and pharmacy prices
- Consent and privacy
- Help

**Facility workspace**
- Overview
- Patient registration
- Appointments
- Live queue
- Triage
- Consultations
- Lab orders/results
- Prescriptions
- Pharmacy/dispensing
- Reports
- Staff and facility settings
- Audit logs

Navigation must be role-aware: users should only see modules they are authorised to use.

### Key screen specifications

#### A. Patient home and booking
- Clear “Book appointment” primary action.
- Facility, department/specialty, clinician (where selectable), date, and available slot.
- Show clinician availability based on configured duty rosters.
- Explain booking status and what the patient should bring.
- Display upcoming appointment and reschedule/cancel options subject to facility policy.
- Support assisted booking by reception for people without smartphones.

#### B. Reception dashboard
- Prominent patient search by name, phone, NIN, or temporary ID.
- “Register new patient” and “Emergency temporary registration” actions.
- Show identity verification status clearly.
- Consent capture before optional sharing; emergency workflow must not delay treatment.
- Today’s appointments, walk-ins, checked-in patients, and waiting counts.
- Fast check-in and queue ticket creation.

#### C. Nurse triage workspace
- Patient token and minimal identifying information.
- Structured symptom and presenting complaint fields.
- Large, easy-to-enter vital-sign fields with units and validation.
- Clear urgency categories and reason/flags.
- AI suggestion, if enabled, visually separated from nurse decision.
- Explicit Confirm / Override controls with reason capture.
- Never silently downgrade a possible emergency.

#### D. Doctor consultation workspace
- Patient banner with identity status, allergies, and critical alerts.
- Chronological encounter history with source/date.
- SOAP note editor: Subjective, Objective, Assessment, Plan.
- Diagnosis, investigations, orders, and prescription panels.
- Voice Scribe as a separate draft/transcription panel when Phase 2 is enabled.
- Save draft and digitally sign actions; signing must be explicit.
- Display AI-generated content as a suggestion, never as a signed clinical fact.

#### E. Pharmacy workspace
- Pending prescriptions and patient/encounter reference.
- Medicine, strength, dosage form, dose, frequency, and duration.
- Allergy and interaction warnings when Phase 3 safety checks are available.
- Dispense, partial dispense, unavailable, and cancel states as approved by workflow.
- Batch/dispensing record and inventory update.
- Capture substitutions and authorisation where required.

#### F. Pharmacy price discovery
- Search by generic name, strength, dosage form, and package size.
- Show licensed participating pharmacies and stock status.
- Display minimum, median, and maximum price in UGX, with district and last-updated time.
- Hide data older than seven days.
- Clearly label unavailable, stale, and unverified data.
- Provide a way to report false stock or price information.
- Do not imply a medicine is safe or suitable merely because it is listed.

#### G. Administrator dashboard
- Today’s appointments, arrivals, waiting patients, completed encounters, and no-shows.
- Waiting-time and workload trends.
- Staff roster and service configuration.
- Data quality and sync status.
- Audit and security events.
- Export controls restricted by permission and logged.

---

## 6. Functional requirements

### Core platform
- Secure login, logout, password reset, session expiry, and account deactivation.
- Facility and department configuration.
- RBAC permissions and facility-level data boundaries.
- Search, pagination, filtering, and duplicate-patient detection.
- Transaction-safe appointment slot reservation to prevent double booking.
- Configurable appointment and queue statuses.
- SMS notification integration, with delivery status and retry handling.
- Structured notes, orders, results, and prescriptions.
- Audit events for record access, creation, edits, exports, and permission changes.
- Data backup, restore, and operational monitoring.

### EHR and clinical records
Use structured, timestamped records rather than one large free-text field. Keep author, facility, encounter, status, and signature metadata. The proposal identifies Patient, Consent, Staff, Appointment, Encounter, Order & Result, Prescription, Medicine Listing, and Audit Log as core entities.

### Interoperability
- Use HL7 FHIR JSON APIs for agreed resources, including Patient, Encounter, Observation, Condition, and MedicationRequest.
- Build adapters to exchange data with participating systems such as UgandaEMR; do not assume every facility is connected.
- Exchange only the agreed data, with patient consent and facility authorisation.
- Preserve source facility, author, timestamps, and provenance.

### AI guardrails
- AI services run separately and asynchronously from core transactions.
- If an AI service is unavailable, booking, registration, triage recording, consultation, and dispensing workflows must continue.
- Triage recommendation requires nurse confirmation.
- History summaries must be restricted to the authenticated patient's records and provide source links.
- Voice Scribe produces editable drafts; the doctor reviews and signs.
- Prescription checks must be based on validated rules/guidelines and reviewed by clinicians.
- Log model version, input references, output, human action, override reason, and timestamp.
- Provide an administrator kill switch for each model.
- Before clinical release: benchmark with Ugandan clinical experts, perform subgroup fairness audits, run at least 60 days of silent shadow mode, audit overrides, and approve formal release.
- Minimise false negatives in triage. Do not use facial expression or general face analysis for core triage.

---

## 7. Technical architecture

### Proposed stack from the project proposal

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend | React.js + Tailwind CSS | Responsive patient portal and facility workspaces |
| Backend | Python + Django REST Framework | Authentication, business rules, REST APIs, administration |
| Database | PostgreSQL | Transactional clinical and operational data |
| AI services | Independent Python microservices | Triage support, RAG history summary, speech transcription |
| Interoperability | HL7 FHIR JSON APIs | Consented exchange with participating facilities |
| Messaging | Africa's Talking SMS/USSD gateway | Reminders and basic-phone access |
| Edge/offline | Local facility mini-server + sync daemon | Continue core operations during internet outages |
| Later mobile | React Native (Phase 4) | Native mobile applications |

### High-level architecture

```text
Patient Web Portal / Staff Web App
              |
       Secure API Gateway
              |
     Django REST Application
       |       |        |
   PostgreSQL  SMS    FHIR Adapter
       |                  |
 Local Facility Edge   Participating EMRs
       |
 Offline Sync + Backup

Separate AI Services (asynchronous):
Triage Assistant | History Summariser | Voice Scribe
       |
Human review, approval, edit, or override in staff UI
```

### Engineering rules
- Keep business rules in the backend; do not trust frontend validation alone.
- Use database transactions for registration linkage, appointment booking, prescription status, and dispensing.
- Use UUID primary keys and consistent timestamps.
- Version APIs and database migrations.
- Make sync operations idempotent and conflict-aware.
- Queue messages and AI jobs; retry safely without duplicating actions.
- Monitor API health, database health, sync backlog, SMS delivery, and edge-server storage.
- Separate development, test/staging, and production environments.
- Use automated CI checks, code review, and deployment rollback procedures.

### Offline-first operation
- The facility edge server must support essential local workflows during internet loss.
- Synchronise asynchronously when connectivity returns.
- Show clear online/offline and last-sync indicators.
- Define conflict-resolution rules for edits made on different devices.
- Encrypt local storage and backups.
- Test power loss, interrupted sync, server restart, backup restore, and paper fallback.
- Provide UPS/solar/inverter planning as a facility deployment requirement.
- Do not claim offline capability until the full outage test passes.

---

## 8. Initial database design

The proposal defines these core entities. Implement them with foreign keys, constraints, indexes, timestamps, and auditability.

| Entity | Essential fields |
|---|---|
| Patient | UUID, encrypted nullable NIN, NIN status, legal name, DOB, sex, phone, address, allergies, next of kin |
| Consent | UUID, patient, sharing scope, authorised facilities, captured time, staff, signature/biometric indicator, revocation time |
| Staff | UUID, user account, council registration number, role, department, facility, active status |
| Appointment | UUID, patient, clinician, specialty, date/time slot, status, SMS status |
| Encounter | UUID, patient, clinician, check-in time, vital signs, symptoms, triage category/score, SOAP notes, diagnosis, signature |
| Order & Result | UUID, encounter, requesting clinician, test code, specimen time, lab staff, result, reference range, verification time |
| Prescription | UUID, encounter, prescriber, NDA generic code, brand, strength, form, dose, frequency, duration, safety overrides, target pharmacy, dispensing status |
| Medicine Listing | UUID, pharmacy, NDA code, formulation, stock quantity, UGX price, wholesale reference, submission time, stale flag |
| Audit Log | UUID, timestamp, staff, target entity/record, operation, IP/device context, authorisation context |

**Additional implementation tables likely required:** Facility, Department, Specialty, DutyRoster, AppointmentSlot, QueueTicket, User, Role, Permission, Pharmacy, Medicine, InventoryBatch, SMSMessage, SyncEvent, AIJob, AIModelVersion, and ClinicalOverride. These are implementation extensions to support the workflows; validate them during detailed schema design.

### Data integrity requirements
- NIN is nullable and encrypted; never use it as the sole primary key.
- Enforce unique active appointment slot allocation for a clinician/slot.
- Preserve historical clinical notes and signed versions; corrections should be traceable.
- Record consent scope and revocation, not just a yes/no flag.
- Record medicine formulation and package details to make price comparisons meaningful.
- Automatically mark medicine listings stale after seven days without update.
- Do not delete audit records through ordinary application workflows.

---

## 9. Security, privacy, and governance

Medical information is highly sensitive. Security and governance are release requirements, not later enhancements.

- Complete a Data Protection Impact Assessment (DPIA).
- Confirm applicable registration and obligations with Uganda's Personal Data Protection Office (PDPO).
- Appoint a designated Data Protection Officer (DPO).
- Obtain legal and institutional advice on the Data Protection and Privacy Act, Cap. 97, and relevant regulations.
- Encrypt data in transit and at rest; apply field-level encryption to sensitive identifiers.
- Enforce least-privilege RBAC and facility-level access restrictions.
- Require strong staff authentication and secure session management.
- Capture granular consent for cross-facility sharing and support revocation.
- Maintain immutable audit trails for access, edits, exports, and administrative actions.
- Establish retention, correction, breach response, backup, and disaster-recovery procedures.
- Assess cloud AI processing and cross-border data transfers before sending any patient data to external services.
- Use de-identified data for approved research only, after required ethics and UNCST processes.
- Never sell, commercialise, or monetise patient health data.

**Regulatory integrations are conditional:** NIRA verification, NDA register access, MoH alignment, PDPO obligations, and any FHIR exchange require formal engagement, permissions, and agreements. Do not simulate an official verification or regulatory approval in the product.

---

## 10. Non-functional requirements and quality targets

| Area | Requirement |
|---|---|
| Reliability | Core workflows must not depend on AI or continuous cloud access. |
| Performance | Patient search, check-in, queue updates, and note entry should remain responsive on low-spec facility computers. Set measurable response-time targets with the pilot facility. |
| Accessibility | Responsive layouts, readable typography, keyboard support, clear focus, high contrast, and large touch targets. |
| Privacy | Least privilege, encryption, consent, and auditability across all modules. |
| Data integrity | Transaction-safe booking, traceable clinical changes, idempotent sync, tested backups. |
| Resilience | Local operation, asynchronous sync, UPS/backup power, and paper fallback. |
| Interoperability | Standards-based FHIR adapters for participating systems only. |
| Maintainability | Documented APIs, migrations, automated tests, monitoring, and release controls. |

### Pilot outcome measures from the proposal
Measure baseline before deployment and compare after the pilot:

- Average waiting time: target greater than 50% reduction.
- Missed appointment rate: target greater than 40% reduction.
- Clinical documentation time: target greater than 50% reduction once voice scribe is deployed.
- Duplicate patient record creation: target below 1%.
- Missed urgent triage cases: target zero.
- Prescription safety warning action rate: target greater than 85% clinician adherence.
- Staff and patient satisfaction: target greater than 80% net positive.

Do not report a target as achieved until it has been measured using an agreed definition and a documented baseline.

---

## 11. Testing and release gates

### Minimum test coverage
- Unit tests for identity, consent, booking, queue, clinical record, order, prescription, and dispensing rules.
- Integration tests for SMS gateway, FHIR adapter, edge sync, and database transactions.
- Permission tests for every role and facility boundary.
- Usability tests with receptionists, nurses, doctors, pharmacists, and patients.
- Security testing for authentication, authorisation, injection, data leakage, and export controls.
- Load tests for busy outpatient periods.
- Recovery tests for power failure, internet outage, interrupted sync, backup restore, and device restart.
- Clinical scenario testing approved by the clinical lead.

### Phase 1 MVP acceptance checklist
- [ ] Register a patient using verified NIN, unverified typed NIN, or temporary hospital ID.
- [ ] Capture and store explicit, granular consent.
- [ ] Configure specialties, clinic schedules, and doctor duty rosters.
- [ ] Book appointments, generate queue tickets, and send SMS without double booking.
- [ ] Record vital signs and presenting symptoms at triage.
- [ ] View previous encounters and create structured clinical notes.
- [ ] Send electronic prescriptions accurately to the pharmacy module.
- [ ] Log every user action, record access, and data export in the audit trail.
- [ ] Successfully back up and restore the local edge database during simulated power/network outages.

**Phase 1 exit gate:** Clinical and reception staff can complete the daily outpatient workflow without paper ledgers, with emergency fallback and recovery procedures proven. The pilot is limited to one outpatient department at one facility until stable.

---

## 12. First 30 days: team action plan

| Workstream | Immediate action | Output |
|---|---|---|
| Governance | Confirm project lead, clinical lead, DPO; begin URSB name clearance and domain checks | Named accountable leads and governance tracker |
| Field discovery | Visit 2–3 facilities and document real workflows, bottlenecks, languages, EMR systems, and pharmacy processes | Approved workflow maps and discovery report |
| Pilot facility | Select one facility and outpatient department; agree scope and responsibilities | Signed MOU and pilot owner |
| Regulatory | Begin formal engagement with NIRA, MoH, NDA, and PDPO | Regulatory engagement and dependency register |
| UX prototype | Co-design booking, reception/triage, and doctor consultation screens | Clickable prototype and usability findings |
| MVP definition | Confirm nine acceptance criteria and prioritised backlog | Signed-off Phase 1 scope and release criteria |

### Suggested sprint sequence after discovery sign-off

1. **Sprint 1:** Project setup, environments, authentication, roles, facility configuration, database foundation.
2. **Sprint 2:** Patient registration, identity states, consent, patient search.
3. **Sprint 3:** Clinician rosters, appointment slots, booking, SMS notifications.
4. **Sprint 4:** Reception check-in, queue tokens, live queue.
5. **Sprint 5:** Triage intake, vital signs, encounter records, clinical notes.
6. **Sprint 6:** Lab orders/results, prescriptions, pharmacy handoff, audit trail.
7. **Sprint 7:** Offline/edge sync, backup/restore, security hardening, user acceptance testing.
8. **Pilot release:** Train staff, run controlled pilot, measure baseline and outcomes, fix issues before expansion.

Sprint lengths should be agreed by the team; this sequence is a planning suggestion, not a duration promised by the proposal.

---

## 13. Definition of done

A feature is not complete merely because its screen exists. It is done when:

- The approved workflow works end to end.
- Backend validation and permission checks are implemented.
- Data is persisted correctly and changes are auditable.
- Loading, empty, error, and offline states are handled.
- Automated tests pass.
- Relevant staff have reviewed and tested the workflow.
- Documentation and operational monitoring are updated.
- Sensitive data is protected and no unauthorised data is exposed.
- The feature has passed its phase-specific acceptance gate.

---

## 14. Explicit boundaries and decisions to resolve

The proposal does not provide final answers for every implementation detail. Resolve these with the pilot facility and clinical/regulatory advisers before production:

- Exact pilot facility, departments, staff roster, patient volumes, and operating hours.
- Hosting and edge-server hardware specifications and ownership.
- Offline conflict-resolution policy and which workflows may be performed on each device.
- SMS templates, languages, costs, consent, and delivery-failure handling.
- Exact clinical guidelines, triage thresholds, alert wording, and sign-off authority.
- Approved medicine/pharmacopeia data source and NDA access method.
- Data retention, patient access/correction procedures, and breach response.
- FHIR profiles, data mappings, and agreements with each participating EMR/facility.
- NIRA integration availability, approval, fees, and certified hardware.
- Whether billing is in MVP: the proposal mentions billing among deterministic functions but does not define a detailed billing workflow or acceptance criterion. Treat it as out of MVP until explicitly approved.
- Whether thermal screening hardware is in the pilot: the proposal places hardware integration in Phase 2 and requires confirmation of abnormal readings with a clinical thermometer.

Do not invent clinical protocols, regulatory approvals, or partner integrations. Record decisions, owners, evidence, and approval dates.

---

## 15. Product experience principles — non-negotiable

1. **Patient dignity first:** no patient is denied or delayed emergency care because of missing NIN or documentation.
2. **Human clinical authority:** nurses, doctors, and pharmacists remain responsible for clinical decisions.
3. **Reliable before intelligent:** deterministic workflows must function even when AI or internet is unavailable.
4. **Consent-led sharing:** patient records are not automatically visible across facilities.
5. **Transparent medicines information:** show source, stock timestamp, formulation, and price range; hide stale listings.
6. **Designed for local conditions:** support low bandwidth, power interruptions, basic phones, and low-spec computers.
7. **Build small, prove value, then scale:** one outpatient department first.

**The immediate production objective is a safe, usable Phase 1 outpatient system—not the entire long-term platform at once.**
