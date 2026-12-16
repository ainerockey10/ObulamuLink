# ObulamuLink — Phase 1 MVP Acceptance

**Version:** 1.0 · December 2026

This document defines what "Phase 1 MVP complete" means. Criteria are binary:
each is either demonstrated with evidence or it is not met. Do not report a
target as achieved until it has been measured against an agreed definition and
documented baseline.

## 1. Acceptance checklist

- [ ] Register a patient using verified NIN, unverified typed NIN, or temporary hospital ID.
- [ ] Capture and store explicit, granular consent.
- [ ] Configure specialties, clinic schedules, and doctor duty rosters.
- [ ] Book appointments, generate queue tickets, and send SMS without double booking.
- [ ] Record vital signs and presenting symptoms at triage.
- [ ] View previous encounters and create structured clinical notes.
- [ ] Send electronic prescriptions accurately to the pharmacy module.
- [ ] Log every user action, record access, and data export in the audit trail.
- [ ] Successfully back up and restore the local edge database during simulated power/network outages.

### Evidence expected per criterion

| # | Criterion | Minimum evidence |
|---|---|---|
| 1 | Identity registration | Three registration flows demonstrated: typed NIN stored `Unverified` and encrypted; `NIRA-Verified` only when a formal integration is enabled (not in MVP); `Temporary-ID` generated for a child/foreigner/undocumented/emergency case with no delay to care. |
| 2 | Consent | Granular scope, authorised facilities, signature indicator and revocation timestamp stored; consent is not a boolean; sharing respects scope and revocation. |
| 3 | Configuration | Facility, departments, specialties, duty rosters and appointment slots configured through the admin workflow and reflected in booking availability. |
| 4 | Booking/queue/SMS | Repeated and concurrent booking attempts cannot double-book; check-in issues a unique queue token; SMS status transitions Pending → Sent/Failed with retry. |
| 5 | Triage | Temperature, BP, pulse, SpO₂ and weight recorded with units; presenting complaint stored; urgency category confirmed/overridden with reason; emergency never silently downgraded. |
| 6 | EHR/notes | Chronological encounter history viewable; SOAP note created as draft, explicitly signed, and corrections preserve the signed original as a new version. |
| 7 | Prescriptions | E-prescription created with generic code, strength, form, dose, frequency and duration; routed to the selected pharmacy; dispensing records batch and updates inventory atomically. |
| 8 | Audit | Every access, write, export and admin action produces an immutable audit row with staff, timestamp, IP/device and authorisation context; attempts to edit/delete audit rows fail. |
| 9 | Backup/recovery | Edge DB backed up and restored under simulated power loss, network outage, interrupted sync, restart and paper fallback; online/offline and last-sync indicators verified. |

## 2. Definition of done

A feature is not complete merely because its screen exists. It is done when:

- The approved workflow works end to end.
- Backend validation and permission checks are implemented.
- Data is persisted correctly and changes are auditable.
- Loading, empty, error and offline states are handled.
- Automated tests pass.
- Relevant staff have reviewed and tested the workflow.
- Documentation and operational monitoring are updated.
- Sensitive data is protected and no unauthorised data is exposed.
- The feature has passed its phase-specific acceptance gate.

## 3. Exit gate

Clinical and reception staff can complete the daily outpatient workflow
**without paper ledgers**, with emergency fallback and recovery procedures
proven. The pilot is limited to **one outpatient department at one facility**
until stable. Offline capability is not claimed until the full outage test
passes.

Additional release conditions:

- DPIA completed, PDPO registration confirmed, DPO appointed.
- Least-privilege RBAC and facility boundaries verified for all six roles.
- Encryption in transit and at rest, with field-level NIN encryption using a
  dedicated key, confirmed.
- Retention, correction, breach-response, backup and DR procedures documented.
- No AI, live NIRA verification, FHIR exchange or simulated regulatory approval
  is in the MVP dependency path.

## 4. Test coverage expectations

### Unit tests (implemented in the backend scaffold)

- Identity status rule, NIN encryption at rest and temporary-ID generation
  (`apps/patients/tests/test_identity.py`).
- Double-booking prevention and queue token generation
  (`apps/appointments/tests/test_booking.py`).
- Audit immutability and context capture (`apps/audit/tests/test_audit.py`).
- Medicine listing 7-day staleness and inventory-safe dispensing
  (`apps/pharmacy/tests/test_pharmacy.py`).
- Note signing, correction versions and triage override reason
  (`apps/clinical/tests/test_clinical.py`).
- RBAC multi-role authorisation and facility scope (`apps/users/tests/test_rbac.py`).
- SMS retry/dry-run behaviour (`apps/notifications/tests/test_sms.py`).
- Sync idempotency and conflict policy (`apps/sync/tests/test_sync.py`).
- FHIR stubs explicitly unimplemented (`apps/interoperability/tests/test_stubs.py`).

### Integration and system tests required before the exit gate

- SMS gateway integration (including delivery failure), FHIR adapter behaviour
  (Phase 3 only), edge sync and database transactions.
- Permission tests for **every role and facility boundary**.
- Usability tests with receptionists, nurses, doctors, pharmacists and patients.
- Security testing: authentication, authorisation, injection, data leakage,
  export controls and exposure of encrypted identifiers.
- Load tests for busy outpatient periods (search, check-in, queue updates,
  note entry) on low-spec facility computers.
- Recovery tests: power failure, internet outage, interrupted sync, backup
  restore, device restart and paper fallback.
- Clinical scenario testing approved by the clinical lead.

## 5. Open decisions to resolve with the pilot facility

Record decisions, owners, evidence and approval dates. Do not invent clinical
protocols, regulatory approvals or partner integrations.

- Exact pilot facility, departments, staff roster, patient volumes and
  operating hours.
- Hosting and edge-server hardware specifications and ownership.
- Offline conflict-resolution policy and which workflows may be performed on
  each device.
- SMS templates, languages, costs, consent and delivery-failure handling.
- Exact clinical guidelines, triage thresholds, alert wording and sign-off
  authority.
- Approved medicine/pharmacopeia data source and NDA access method.
- Data retention, patient access/correction procedures and breach response.
- FHIR profiles, data mappings and agreements with each participating
  EMR/facility.
- NIRA integration availability, approval, fees and certified hardware.
- Whether billing is in MVP (proposal mentions it but defines no workflow or
  acceptance criterion — treat as out of MVP until approved).
- Whether thermal screening hardware is in the pilot (Phase 2; abnormal
  readings must be confirmed with a clinical thermometer).
