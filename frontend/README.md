# ObulamuLink frontend — Phase 1 MVP

Runnable React + Vite + Tailwind implementation of the deterministic outpatient core.

## Run

```powershell
npm install
npm run dev      # http://localhost:5173
npm run build    # production bundle in dist/
npm run preview  # serve the production bundle
```

Node 20.19+ / 22.12+ required. No backend or database is needed — the demo uses a local, persisted data layer (`src/store/AppStore.jsx`) seeded with fictional records.

The public site has two pages: `/` (the ObulamuLink landing page with the photo slider) and `#/workspaces` (the role chooser). Sign out returns to the landing page.

## Demo walkthrough (one patient, end to end)

1. **Receptionist** → *Register new patient* → choose *Unverified typed NIN* or *Temporary facility ID*, capture consent.
2. **Patient** → *Book appointment* → pick specialty, clinician, date and a free slot. A conflicting slot cannot be reserved.
3. **Receptionist** → *Appointments* → *Check in* → a queue token is issued and an SMS is queued.
4. **Triage Nurse** → *Triage* → enter symptoms and vitals. A deterministic rule flag appears; confirm urgency or override with a reason.
5. **Doctor** → *Consultations* → write the SOAP note, save a draft, order a lab test, create a prescription, then **Sign note**.
6. **Pharmacist** → *Dispensing* → verify and dispense (or mark partial/unavailable).
7. **Patient** → *Medicines & prices* → compare median/min/max prices; listings older than seven days are hidden.
8. **Administrator** → *Audit logs* → inspect the actions recorded at each step.

Use the topbar's **Simulate outage** toggle to see that local workflows continue while sync is queued.

## Structure

```text
src/
├── design/tokens.js       # exact colour tokens from the blueprint
├── data/seed.js           # fictional seed data
├── store/AppStore.jsx     # reducer, localStorage persistence, audit logging
├── lib/utils.js           # formatting and helpers
├── components/
│   ├── ui/                # Button, Card, StatusChip, Modal, Table, Toasts…
│   └── layout/AppShell.jsx# role-aware navigation, connectivity indicator
└── modules/
    ├── auth/Login.jsx
    ├── patient/PatientPortal.jsx
    ├── reception/Reception.jsx
    ├── triage/Triage.jsx
    ├── doctor/Doctor.jsx
    ├── pharmacy/Pharmacy.jsx
    ├── admin/Admin.jsx
    └── shared/index.jsx   # booking, patient search, medicine price table
```

## Notes

- The data layer is intentionally local so the MVP can be demonstrated without infrastructure. The production backend is in `../backend`, and the engineering contract (endpoints, validation, transactions) is described in `../docs/ARCHITECTURE.md`.
- AI features are shown as clearly labelled **Phase 2** placeholders and are never in the critical path.
- NIRA verification is disabled until formally approved; typed NINs are always recorded as *Unverified*.
