# ObulamuLink

**A human-centred digital health platform for Uganda's outpatient care.**

ObulamuLink connects patients, receptionists, triage nurses, doctors, pharmacists and administrators around one reliable nine-step outpatient journey: **book → check in → triage → consult → prescribe → dispense**. It is built on a strict principle:

> **Reliable before intelligent.** The deterministic core works without AI and without continuous internet. AI is an optional assistant, never the clinical authority.

This repository contains a runnable **Phase 1 MVP frontend** and the **Django REST Framework backend scaffold** that defines the production path, plus architecture and governance documentation.

---

## Quick start (MVP demo)

Requirements: **Node.js 20.19+ / 22.12+** (Node 24 works) and npm.

```powershell
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** for the ObulamuLink landing page. Its photos appear full-size beside the words, with a glass caption that slides across after a five-second pause. The site also has short pages explaining the project — **What we are building, Why it matters, How it works, Who it serves, Roadmap, Safety & privacy, Get involved** — linked from the navigation bar. Click **Choose your workspace** in the top-right corner to open the separate role-selection page (`#/workspaces`), then pick a role to enter its workspace. No account or database is needed — the demo uses seeded sample data persisted in your browser's `localStorage`.

Production build:

```powershell
cd frontend
npm run build
npm run preview
```

Reset demo data at any time via **Administrator → Settings → Reset demo data**.

---

## What works in the MVP

| Flow | Where to try it |
|---|---|
| Register a patient with an unverified typed NIN, or an emergency temporary ID (NIRA-Verified is disabled until formal integration) | Receptionist → Patient registration / Emergency temporary registration |
| Capture granular, revocable consent with scope and authorised facilities | Receptionist → Register new patient; Patient → Consent & privacy |
| Book an appointment from a real duty roster, with double-booking prevention and an SMS queue entry | Patient → Book appointment; Receptionist → Assisted booking |
| Check in and issue a queue token | Receptionist → Today's appointments → Check in |
| Record symptoms and vital signs, with deterministic urgency flags, nurse confirmation and audited overrides | Triage Nurse → Triage |
| View history, write a SOAP note, save a draft and explicitly sign it | Doctor → Consultations |
| Order lab tests and record verified results | Doctor → Lab orders/results |
| Create a structured e-prescription and send it to the pharmacy module | Doctor → Consultations → Create prescription |
| Verify and dispense (full, partial, unavailable, cancel) | Pharmacist → Dispensing |
| Search medicine stock and prices with median/min/max, timestamps and the seven-day stale rule | Patient → Medicines & prices; Pharmacist → Stock & prices |
| Every action written to an immutable, filterable audit trail | Administrator → Audit logs |
| Simulate an internet outage; local workflows continue and sync is queued | Topbar → Simulate outage / Restore connection |

**Not in the MVP (by design):** AI triage/history/voice, live NIRA verification, FHIR exchange, prescription safety rules, USSD, native mobile, billing, multi-facility rollout. Their controls are shown as disabled/phase-labelled placeholders so the roadmap is visible without putting them in the critical path.

---

## Repository structure

```text
ObulamuLink/
├── frontend/                 # React + Vite + Tailwind — runnable Phase 1 MVP
│   └── src/
│       ├── design/tokens.js  # Exact colour tokens from the blueprint
│       ├── data/seed.js      # Fictional sample data
│       ├── store/AppStore.jsx# Reducer + localStorage + audit logging
│       ├── components/       # Reusable UI and role-aware app shell
│       └── modules/          # auth, patient, reception, triage, doctor, pharmacy, admin, shared
├── backend/                  # Django REST Framework production scaffold
│   ├── config/               # settings split by environment, URLs, Celery
│   └── apps/                 # users, facilities, patients, appointments, clinical,
│                             # pharmacy, audit, notifications, interoperability, sync
├── docs/                     # PRODUCT, ARCHITECTURE, DATA_MODEL, DESIGN_SYSTEM, MVP_ACCEPTANCE
├── scripts/                  # Quick-start and verification helpers
├── .env.example              # Configuration reference
└── README.md
```

### Architecture at a glance

```text
Patient Web Portal / Staff Web App        (React + Tailwind)
               |
        Secure API Gateway / RBAC          (Django REST Framework)
               |
    PostgreSQL  ·  SMS gateway  ·  FHIR adapter (Phase 3)
               |
  Local facility edge server + sync daemon (offline-first)
               |
  Separate AI microservices (Phase 2+) — asynchronous, human-reviewed
```

Business rules live in the backend. Clinical, booking, identity and dispensing changes are transactional, UUID-keyed, timestamped and auditable.

---

## Phases

| Phase | Scope | Status here |
|---|---|---|
| 0 — Discovery | Facility visits, MOU, workflow sign-off, governance | Planning input; not code |
| **1 — Production MVP** | Deterministic outpatient core | **Runnable frontend + backend scaffold** |
| 2 — AI assistants | Triage support, history RAG, voice scribe — shadow mode first | Not started (controls stubbed) |
| 3 — Network | NIRA verification, FHIR exchange, safety rules, pharmacy portal | Not started (adapters stubbed) |
| 4 — Research & scale | Research AI, native mobile, multi-district | Not started |

Phase 1 exit gate: clinical and reception staff complete the daily outpatient workflow without paper ledgers, with emergency fallback and proven recovery — limited to one outpatient department at one facility.

---

## Design system

The exact blueprint palette is centralised in `frontend/src/design/tokens.js` and mirrored in `tailwind.config.js`:

| Token | Hex |
|---|---|
| Primary teal | `#087F8C` |
| Deep teal | `#075B63` |
| Healthcare green | `#15966A` |
| Soft mint | `#E8F5F1` |
| Warm amber | `#F2B544` |
| Emergency red | `#C93636` |
| Background / Surface | `#F5F8FA` / `#FFFFFF` |
| Text / Secondary / Border | `#172B36` / `#61727D` / `#DCE5E9` |

Urgency is **never** conveyed by colour alone — every status shows a text label and, where useful, an icon. Emergency red is reserved for high-risk states.

---

## Governance & safety notes

- **No real patient data.** All seeded records are fictional.
- Emergency care is never delayed by missing identification.
- NIN is nullable, encrypted at rest and never a primary key; typed NINs remain *Unverified* until formal NIRA approval.
- Cross-facility record visibility requires granular, revocable consent.
- Audit records are not deletable through ordinary application workflows.
- Patient data is never sold, commercialised or monetised.
- NIRA, NDA, MoH, PDPO and FHIR integrations require formal agreements — the demo does not simulate regulatory approval.
- Before clinical release: DPIA, PDPO registration, DPO appointment, clinical validation, shadow mode, fairness audits and outage/recovery tests are required. See `docs/MVP_ACCEPTANCE.md`.

---

## Pushing to GitHub

Git is not installed in the environment where this MVP was generated, so the folder is **not yet a Git repository**. Install Git (https://git-scm.com), then from this folder:

```powershell
git init
git add .
git commit -m "feat: ObulamuLink Phase 1 MVP (frontend + backend scaffold + docs)"
git remote add origin https://github.com/<your-org>/obulamulink.git
git branch -M main
git push -u origin main
```

Before the first push, confirm `git status` is clean and that no `.env` or credential files are staged. The provided `.gitignore` already excludes dependencies, build output, virtual environments, local databases and secrets.

---

## License / ethics

Patient health data will never be sold, commercialised or monetised. Choose and record an open-source code license with your governance team before publication.
