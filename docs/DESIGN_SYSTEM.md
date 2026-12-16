# ObulamuLink — Design System

**Version:** 1.0 · December 2026

The interface should feel calm, trustworthy, modern and appropriate for a
clinical environment. Avoid clutter, decorative gradients everywhere, tiny
text and overly dense dashboards. Validate contrast and usability with actual
clinical staff and patients.

## 1. Colour tokens (exact)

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

### Colour rules (non-negotiable)

- **Urgency is never conveyed by colour alone.** Always show a text label and,
  where useful, an icon — e.g. `Emergency` with an alert icon and a red border,
  `Priority` with amber and a label, `Routine` with neutral styling.
- **Red (`#C93636`) is reserved for emergency/high-risk alerts only.** Never use
  it for ordinary buttons, destructive-but-routine actions or decoration.
- Keep the same meaning for each colour throughout the application. Green means
  confirmed/success, amber means caution/attention, teal means action/navigation.
- Use high-contrast text and visible keyboard focus. Validate WCAG contrast,
  especially for small text and status badges.
- For urgent states, pair colour with text, icon and (where relevant) position
  in the queue — never rely on hue perception.

## 2. Typography

- Choose **Inter** or **Roboto** and use it consistently. Do not mix fonts
  across the patient portal and facility workspaces.
- Page title: **24–28 px**; section heading: **18–20 px**; body: **14–16 px**;
  supporting text: **at least 12–13 px**.
- Use generous spacing, clear labels, large touch targets and short forms.
- Body text uses `#172B36`; secondary/hint text uses `#61727D` on `#FFFFFF` or
  `#F5F8FA`.

## 3. Component and status conventions

### Layout
- Prefer tables for operational lists (queue, appointments, inventory) and
  cards for summaries (today's counts, patient banner).
- Design mobile-first for patients and responsive tablet/desktop workspaces for
  facility staff.
- Keep critical actions visible; do not hide frequent tasks inside menus.

### Status chips
Use consistent labelled chips with a colour accent plus text:

| Status | Treatment |
|---|---|
| Booked | Teal outline, label "Booked" |
| Checked-in | Primary teal fill/outline, label "Checked-in" |
| Waiting | Soft mint background, label "Waiting" |
| In consultation | Deep teal, label "In consultation" |
| Completed | Healthcare green `#15966A`, label "Completed" |
| Cancelled | Neutral border, label "Cancelled" |
| No-show | Amber `#F2B544` accent + label "No-show" |
| Emergency | Emergency red `#C93636` + alert icon + label "Emergency" |
| Priority | Amber `#F2B544` + label "Priority" |
| Routine | Neutral/secondary text + label "Routine" |
| Offline | Amber `#F2B544` + label "Offline — last sync …" |
| Stale listing | Amber `#F2B544` + label "Stale — not current" |

### Required states for every major workflow
Loading, empty, success, validation/error and offline states. Never leave a
blank screen or an unexplained spinner. Show clear online/offline and
last-sync indicators in facility workspaces.

### Role-aware navigation
- **Patient portal:** Home · Book an appointment · My appointments · My health
  records · Lab results · Medicines and pharmacy prices · Consent and privacy ·
  Help.
- **Facility workspace:** Overview · Patient registration · Appointments · Live
  queue · Triage · Consultations · Lab orders/results · Prescriptions ·
  Pharmacy/dispensing · Reports · Staff and facility settings · Audit logs.
- Users only see modules they are authorised to use.

### Key workspace conventions
- **Reception:** prominent search by name, phone, NIN or temporary ID;
  "Register new patient" and "Emergency temporary registration" actions;
  identity status shown explicitly; consent capture before optional sharing,
  never before emergency treatment.
- **Triage:** token and minimal identifying information; structured complaint
  and large vital-sign fields with units; Confirm / Override controls with
  reason capture; AI suggestion (Phase 2) visually separated from nurse decision.
- **Consultation:** patient banner with identity status and allergies;
  chronological history; SOAP editor; Save draft and Sign as distinct actions;
  AI content (Phase 2) labelled as a suggestion, never as a signed fact.
- **Pharmacy:** dose/form/duration shown clearly; dispense, partial dispense,
  unavailable and cancel states; batch capture and inventory update.
- **Price discovery:** generic name, strength, form and package size; licensed
  pharmacy, stock status, last-updated time and minimum/median/maximum in UGX;
  listings older than seven days hidden; never imply safety from listing.

## 4. Accessibility rules

- Responsive layouts; readable typography; keyboard support for every action.
- Visible focus rings and logical focus order; no colour-only status meaning.
- Large touch targets (patients may be stressed, older or using basic devices).
- High-contrast text; verify WCAG AA contrast for badges and small text.
- Clear labels and error messages associated with their fields; do not rely on
  placeholder text as the only label.
- Support low bandwidth: avoid heavy animations, prefer progressive rendering
  and keep critical workflows usable on low-spec computers.
- Provide text equivalents for icons and never communicate urgency with an icon
  alone — pair icon, text label and colour.
