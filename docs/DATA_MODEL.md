# ObulamuLink — Data Model

**Version:** 1.0 · **Phase 1 MVP ·** December 2026

All entities use a **UUID primary key** and `created_at` / `updated_at`
timestamps. Money is stored as `DECIMAL` (UGX), observations carry explicit
units, and sensitive identifiers are never primary keys.

## 1. Entity relationships (simplified)

```text
Facility ──< Department ──< Staff
   │             │            │
   │             │            ├──< DutyRoster >── Specialty
   │             │            ├──< AppointmentSlot >── Specialty
   │             │            └──< Appointment (clinician)
   │             │
   │             ├──< User
   │             ├──< Pharmacy (optional)
   │             └──< Encounter
   │
Patient ──< Consent >── Facility (authorised_facilities, M2M)
   │          └── captured_by ── Staff
   ├──< Appointment >── AppointmentSlot
   ├──< QueueTicket >── Appointment / Facility / Department
   ├──< Encounter >── Staff (clinician)
   │        ├──< VitalSigns
   │        ├──< SOAPNote (parent -> prior version)
   │        ├──< LabOrder ──< LabResult
   │        └──< Prescription ──< Dispensation
   │                    └── target_pharmacy ── Pharmacy
   ├──< SyncEvent (optional facility source)
   └── merged_into ── Patient (record linkage)

Pharmacy ──< MedicineListing >── Medicine
        └──< InventoryBatch >── Medicine
        └──< Dispensation

User ──< UserRole >── Role ──< Permission
Staff ──< AuditLog (acting staff)      AuditLog ── target_record_uuid (any entity)
```

## 2. Identity and access

### User (custom `users.User`)
| Field | Type / notes |
|---|---|
| `id` | UUID PK |
| `email` | unique, used as `USERNAME_FIELD` |
| `full_name`, `phone` | text |
| `facility` | FK → Facility, nullable (SET_NULL) — the facility boundary |
| `roles` | M2M → Role through `UserRole` |
| `is_staff`, `is_active`, `is_superuser` | flags |
| `created_at`, `updated_at` | timestamps |

### Role, Permission, UserRole
- **Role:** `name` (one of the six role values, unique), `description`,
  `is_clinical`, M2M `permissions`.
- **Permission:** `code` (unique, e.g. `sign_note`, `export_data`), `name`,
  `description`.
- **UserRole:** `user`, `role`, `authorised_by`, `authorised_at`, `is_active`;
  unique `(user, role)`. **A user may hold more than one role only when an
  active authorisation row exists.** Revocation sets `is_active=False`; rows
  are not hard-deleted.

### Staff (`users.Staff`)
| Field | Type / notes |
|---|---|
| `id` | UUID PK |
| `user` | one-to-one → User |
| `council_reg_number` | professional registration number |
| `role` | FK → Role (PROTECT) |
| `department`, `facility` | FK → Department (nullable), Facility |
| `active` | boolean |

Every clinical action records the acting Staff. This is the link between a
login and a accountable clinician.

### Facility, Department, Specialty, DutyRoster
- **Facility:** `name`, `code` (unique), `district`, `address`, `phone`,
  `is_active`.
- **Department:** `facility` FK, `name`, `code`, `is_active`; **unique
  `(facility, code)`**.
- **Specialty:** `name` and `code` unique, `description`, `is_active`.
- **DutyRoster:** `facility`, `staff`, `specialty`, `date`, `shift_start`,
  `shift_end`, `is_active`; **unique `(staff, date, shift_start)`**; constraint
  `shift_end > shift_start`.

## 3. Patient identity and consent

### Patient (`patients.Patient`)
| Field | Type / notes |
|---|---|
| `id` | UUID PK — **stable internal identifier** |
| `registered_facility` | FK → Facility, nullable |
| `nin` | **EncryptedCharField (Fernet), nullable**; never a PK, never serialised out |
| `nin_hash` | HMAC-SHA256 of normalised NIN, indexed — duplicate detection only |
| `nin_status` | `Unverified` \| `NIRA-Verified` \| `Temporary-ID` (default `Unverified`) |
| `temporary_id` | unique, nullable; facility-scoped generated ID |
| `legal_name`, `dob`, `sex`, `phone`, `address`, `allergies`, `next_of_kin` | demographic/clinical safety fields |
| `merged_into` | self-FK for auditable record linkage |
| `active` | boolean (false when merged) |

**Integrity rules:** NIN is nullable and encrypted; a typed/scanned NIN is
always `Unverified` until formal NIRA integration is approved and enabled;
no identifier is required to register an emergency patient; duplicate records
are linked (not deleted) with dependent rows re-pointed to the surviving UUID
inside a transaction.

### Consent (`patients.Consent`)
| Field | Type / notes |
|---|---|
| `id` | UUID PK |
| `patient` | FK → Patient |
| `sharing_scope` | `Internal-Facility-Only` \| `Enrolled-Network` \| `Referral-Specific` |
| `authorised_facilities` | M2M → Facility |
| `captured_at` | timestamp of capture |
| `captured_by` | FK → Staff, nullable |
| `signature_indicator` | boolean |
| `revocation_at` | timestamp, nullable; `is_active = (revocation_at is None)` |
| `notes` | text |

Consent is granular (scope + facilities + signature), not a yes/no flag.
Revocation is timestamped; historic consent rows are preserved.

## 4. Scheduling and queue

### AppointmentSlot
`facility`, `specialty`, `clinician` (Staff), `start`, `end`, `capacity`
(default 1), `is_active`; constraint `end > start`.

### Appointment
`patient`, `clinician`, `specialty`, `slot`, `status`, `sms_status`,
`booked_by` (Staff), `notes`.
**Constraint:** partial unique `(clinician, slot)` where status ∈
`{Booked, Confirmed, Checked-In}` — prevents double booking at the DB level.
Booking additionally locks the slot row and re-checks capacity in a
transaction.

### QueueTicket
`appointment` (nullable), `patient`, `facility`, `department` (nullable),
`ticket_number` (unique, facility+date+sequence), `status`, `issued_at`,
`called_at`, `completed_at`.

## 5. Clinical records

### Encounter
`patient`, `clinician`, `appointment` (nullable), `facility`, `check_in_at`,
`symptoms`, `triage_category`, `triage_score`, `triage_suggested_category`,
`triage_confirmed_by` (Staff), `triage_override_reason`, `diagnosis`,
`status`.

### VitalSigns
`encounter` FK, `temperature_c`, `bp_systolic_mmhg`, `bp_diastolic_mmhg`,
`pulse_bpm`, `spo2_percent`, `weight_kg`, `recorded_at`, `recorded_by`.
Structured with explicit units; no single free-text blob.

### SOAPNote
`encounter`, `subjective`, `objective`, `assessment`, `plan`, `diagnosis`,
`status` (`Draft` \| `Signed`), `version`, `parent` (self-FK), `signed_by`,
`signed_at`; **unique `(encounter, version)`**. A note is clinical fact only
after an explicit signature. Corrections create a new version; signed originals
are never mutated.

### LabOrder / LabResult
- **LabOrder:** `encounter`, `requesting_clinician`, `test_code`,
  `specimen_time`, `status` (`Ordered` \| `Collected` \| `In-Progress` \|
  `Completed` \| `Cancelled`), `notes`.
- **LabResult:** `lab_order`, `lab_staff`, `result`, `reference_range`,
  `verification_time`, `verified`.

## 6. Pharmacy

### Prescription
`encounter`, `prescriber`, `nda_generic_code`, `brand`, `strength`, `form`,
`dose`, `frequency`, `duration_days`, `safety_override`,
`safety_override_reason`, `target_pharmacy`, `dispensing_status`, `notes`.
Safety overrides require a documented reason. Safety checks are advisory;
a qualified professional decides.

### Pharmacy, Medicine, MedicineListing
- **Pharmacy:** `name`, `license_number` (unique), `district`, `address`,
  `phone`, `facility` (nullable), `is_active`.
- **Medicine:** `name`, `nda_code` (unique), `generic_name`, `strength`, `form`.
- **MedicineListing:** `pharmacy`, `medicine`, `nda_code`, `formulation`,
  `package_details`, `stock_qty`, `price_ugx`, `wholesale_ref`, `submitted_at`,
  `is_stale`, `report_abuse_count`. Formulation and package details make price
  comparisons meaningful. **`is_stale` is set automatically after seven days
  without an update** and cleared when the listing is refreshed.

### InventoryBatch, Dispensation
- **InventoryBatch:** `pharmacy`, `medicine`, `batch_number`, `quantity`,
  `expiry_date`, `received_at`; unique `(pharmacy, medicine, batch_number)`.
- **Dispensation:** `prescription`, `pharmacy`, `dispensed_by`, `dispensed_at`,
  `items` (JSON list of batch/quantity lines), `notes`.

## 7. Platform records

### AuditLog (append-only)
`timestamp`, `staff`, `staff_user`, `target_entity`, `target_record_uuid`,
`operation` (`SELECT` \| `INSERT` \| `UPDATE` \| `DELETE` \| `EXPORT` \| `LOGIN`
\| `LOGOUT` \| `PERMISSION_CHANGE` \| `SYNC`), `ip_address`, `device`,
`authorisation_context`, `details` (JSON). Instance and queryset update/delete
raise `ImmutableRecordError`; corrections are new events.

### SMSMessage
`recipient`, `message`, `status` (`Pending` \| `Sent` \| `Delivered` \|
`Failed` \| `Dry-Run`), `gateway_message_id`, `retry_count`, `last_error`,
`sent_at`, `target_entity`, `target_record_uuid`.

### SyncEvent (edge outbox)
`event_type` (`Create` \| `Update` \| `Delete`), `entity`, `record_uuid`,
`source_facility`, `payload` (JSON), `version`, `status` (`Pending` \|
`Synced` \| `Failed` \| `Conflict`), `attempts`, `last_error`,
`conflict_resolution` (`Server-Wins` \| `Local-Wins` \| `Manual`), `synced_at`.
Push uses the event UUID as an idempotency key.

## 8. Enum status reference

| Entity | Values |
|---|---|
| NIN status | `Unverified`, `NIRA-Verified`, `Temporary-ID` |
| Sex | `female`, `male`, `intersex`, `unknown` |
| Consent scope | `Internal-Facility-Only`, `Enrolled-Network`, `Referral-Specific` |
| Appointment status | `Booked`, `Confirmed`, `Checked-In`, `Completed`, `Cancelled`, `No-Show` |
| SMS status (appointment) | `Pending`, `Sent`, `Failed`, `Not-Required` |
| Queue status | `Waiting`, `In-Consultation`, `Completed`, `Cancelled` |
| Encounter status | `Triage`, `In-Consultation`, `Completed`, `Cancelled` |
| Triage category | `Emergency`, `Priority`, `Routine` |
| Note status | `Draft`, `Signed` |
| Lab order status | `Ordered`, `Collected`, `In-Progress`, `Completed`, `Cancelled` |
| Prescription status | `Pending`, `Partial`, `Dispensed`, `Cancelled` |
| Medicine listing | `is_stale` boolean (auto-set after 7 days) |
| Roles | `patient`, `receptionist`, `triage_nurse`, `doctor`, `pharmacist`, `administrator` |
| Audit operation | `SELECT`, `INSERT`, `UPDATE`, `DELETE`, `EXPORT`, `LOGIN`, `LOGOUT`, `PERMISSION_CHANGE`, `SYNC` |
| Sync status | `Pending`, `Synced`, `Failed`, `Conflict` |

## 9. Reserved (not implemented in MVP)

The blueprint mentions `AIJob`, `AIModelVersion` and `ClinicalOverride`. These
belong to Phase 2 and Phase 3 and are deliberately **not** part of the Phase 1
schema or dependency path. FHIR resource mappings and NIRA verification
records are also deferred until the relevant approvals and agreements exist.
