import React from 'react';
import {
  Activity, ArrowRight, BarChart3, CalendarDays, CheckCircle2, ClipboardList,
  FileHeart, FlaskConical, HeartPulse, LockKeyhole, MapPin, Package, Pill,
  ScrollText, ShieldCheck, Stethoscope, Users, WifiOff,
} from 'lucide-react';
import { GlassCard, SiteLayout } from './SiteChrome';

function NextLink({ hash, label }) {
  return (
    <a href={hash} className="mt-10 inline-flex items-center gap-2 text-sm font-semibold text-[#F2B544] hover:underline">
      {label} <ArrowRight size={16} />
    </a>
  );
}

export function AboutPage() {
  return (
    <SiteLayout
      active="about"
      eyebrow="01 · What we are building"
      title="A connected outpatient journey for Uganda."
      subtitle="ObulamuLink brings booking, triage, clinical records, prescriptions and pharmacy information into one dependable workflow — designed for the realities of Ugandan healthcare."
    >
      <div className="grid gap-5 lg:grid-cols-3">
        {[
          { icon: Activity, title: 'Reliable before intelligent', body: 'The deterministic core — registration, appointments, queues, records and dispensing — works without AI and without continuous internet. AI is an assistant, never the authority.' },
          { icon: HeartPulse, title: 'Dignity for every patient', body: 'An internal UUID is the stable identifier. A NIN is optional and encrypted. Children, foreigners and undocumented patients receive a temporary ID and are never delayed in an emergency.' },
          { icon: ShieldCheck, title: 'Consent-led and auditable', body: 'Records are shared only with explicit, granular, revocable consent. Every access, edit, export and administrative action is written to an immutable audit trail.' },
        ].map(({ icon: Icon, title, body }) => (
          <GlassCard key={title}>
            <span className="grid h-10 w-10 place-items-center rounded-xl border border-white/20 bg-white/10"><Icon size={18} /></span>
            <h2 className="mt-4 font-display text-title-md">{title}</h2>
            <p className="mt-2 text-body-md text-white/65">{body}</p>
          </GlassCard>
        ))}
      </div>

      <GlassCard className="mt-6">
        <p className="font-editorial text-headline-sm italic text-[#F2B544]">Start small, prove value, then scale.</p>
        <p className="mt-2 max-w-3xl text-body-md text-white/70">
          The first release is limited to one outpatient department at one pilot facility. We prove the daily workflow works without paper ledgers — including emergency fallback and recovery — before expanding.
        </p>
      </GlassCard>
      <NextLink hash="#/why" label="See why this matters" />
    </SiteLayout>
  );
}

export function WhyPage() {
  const problems = [
    { icon: Users, title: 'Reception congestion', body: 'Morning queues form while staff retrieve paper files and repeat administrative intake, delaying triage.' },
    { icon: MapPin, title: 'Blind patient travel', body: 'Patients travel across districts only to find the specialist they needed is not on duty that day.' },
    { icon: FileHeart, title: 'Fragmented histories', body: 'Records stay locked in paper books or isolated systems, so tests are repeated and allergies are lost.' },
    { icon: ClipboardList, title: 'Documentation burden', body: 'Doctors spend a large share of consultation time writing notes instead of examining patients.' },
    { icon: Pill, title: 'Medicine price opacity', body: 'With a paper prescription, families have no idea which licensed pharmacy has stock or what is a fair price.' },
  ];
  return (
    <SiteLayout
      active="why"
      eyebrow="02 · Why it matters"
      title="Five bottlenecks we are designed to remove."
      subtitle="These are the point-of-care problems observed in Ugandan health centres — not hypothetical features. Each one has a direct counterpart in the platform."
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {problems.map(({ icon: Icon, title, body }, i) => (
          <GlassCard key={title}>
            <div className="flex items-start justify-between">
              <span className="grid h-10 w-10 place-items-center rounded-xl border border-white/20 bg-white/10"><Icon size={18} /></span>
              <span className="font-editorial text-title-lg italic text-[#F2B544]">0{i + 1}</span>
            </div>
            <h2 className="mt-4 font-display text-title-md">{title}</h2>
            <p className="mt-2 text-body-md text-white/65">{body}</p>
          </GlassCard>
        ))}
        <GlassCard className="sm:col-span-2 lg:col-span-1">
          <span className="grid h-10 w-10 place-items-center rounded-xl border border-white/20 bg-white/10"><CheckCircle2 size={18} /></span>
          <h2 className="mt-4 font-display text-title-md">Measured, not claimed</h2>
          <p className="mt-2 text-body-md text-white/65">Targets like a 50% reduction in waiting time only count after a documented baseline and an agreed measurement definition.</p>
        </GlassCard>
      </div>
      <NextLink hash="#/how-it-works" label="See the nine-step journey" />
    </SiteLayout>
  );
}

export function HowPage() {
  const steps = [
    ['01', 'Appointment', 'Book online, by phone or as a walk-in. Slots follow the clinician roster and real capacity.'],
    ['02', 'Reception', 'Find or register the patient, record identity status, capture consent and check in.'],
    ['03', 'Triage intake', 'Nurse records the complaint and vitals: temperature, BP, pulse, SpO₂ and weight.'],
    ['04', 'Urgency review', 'A rule-based flag suggests Emergency, Priority or Routine. The nurse confirms or overrides.'],
    ['05', 'Queue routing', 'A consultation token is issued; waiting-area displays show the token, not private details.'],
    ['06', 'History review', 'The doctor sees a chronological summary of encounters, conditions, allergies and results.'],
    ['07', 'Consultation', 'Structured SOAP notes are saved as drafts and explicitly signed by the doctor.'],
    ['08', 'Prescription & tests', 'Lab orders and e-prescriptions are created. Safety checks are advisory and reviewed by a clinician.'],
    ['09', 'Dispensing & follow-up', 'The pharmacist dispenses; the patient gets instructions, price information and reminders.'],
  ];
  return (
    <SiteLayout
      active="how"
      eyebrow="03 · How it works"
      title="Nine steps, one continuous record."
      subtitle="The product is designed around this end-to-end outpatient journey. Each step writes structured, timestamped data to the same patient record."
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {steps.map(([num, title, body]) => (
          <GlassCard key={num}>
            <span className="font-editorial text-title-lg italic text-[#F2B544]">{num}</span>
            <h2 className="mt-1 font-display text-title-md">{title}</h2>
            <p className="mt-2 text-body-md text-white/65">{body}</p>
          </GlassCard>
        ))}
      </div>
      <div className="mt-6 rounded-2xl border border-amber-300/30 bg-amber-400/10 p-5 text-body-md text-amber-100/85">
        <strong className="text-[#F2B544]">Emergency rule:</strong> no patient is ever delayed by missing identification or registration. A temporary facility ID is issued immediately and records can be linked later through an auditable process.
      </div>
      <NextLink hash="#/people" label="See who it serves" />
    </SiteLayout>
  );
}

export function PeoplePage() {
  const roles = [
    { icon: HeartPulse, role: 'Patient', body: 'Books visits, views permitted records and results, manages sharing consent and checks medicine availability and prices.' },
    { icon: Users, role: 'Receptionist', body: 'Searches and registers patients, records NIN status, assigns temporary IDs, captures consent and manages the waiting queue.' },
    { icon: Activity, role: 'Triage nurse', body: 'Records symptoms and vital signs, reviews urgency flags and confirms or overrides the category with a reason.' },
    { icon: Stethoscope, role: 'Doctor', body: 'Reviews history, conducts the encounter, writes and signs structured notes, orders tests and prescribes medicines.' },
    { icon: Pill, role: 'Pharmacist', body: 'Verifies e-prescriptions, records dispensed batches and keeps medicine stock and price listings current.' },
    { icon: BarChart3, role: 'Administrator', body: 'Configures the facility, departments, rosters and accounts, monitors activity and inspects audit trails.' },
  ];
  return (
    <SiteLayout
      active="people"
      eyebrow="04 · Who it serves"
      title="Six roles, one shared workflow."
      subtitle="Access is role-based, facility-scoped and least-privilege. Users see only the modules they are authorised to use, and sensitive clinical actions always record the acting staff member."
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {roles.map(({ icon: Icon, role, body }) => (
          <GlassCard key={role}>
            <span className="grid h-10 w-10 place-items-center rounded-xl border border-white/20 bg-white/10"><Icon size={18} /></span>
            <h2 className="mt-4 font-display text-title-md">{role}</h2>
            <p className="mt-2 text-body-md text-white/65">{body}</p>
          </GlassCard>
        ))}
      </div>
      <NextLink hash="#/roadmap" label="See the build roadmap" />
    </SiteLayout>
  );
}

export function RoadmapPage() {
  const phases = [
    ['0', 'Discovery', 'Facility visits, workflow mapping, pilot MOU, governance and prototype testing.', 'Before production'],
    ['1', 'Production MVP', 'Deterministic outpatient core: identity, consent, booking, queue, triage, EHR, lab, prescriptions, dispensing, audit, offline backup.', 'Current focus'],
    ['2', 'AI assistants', 'Triage support, record-only history summaries and voice scribe — in shadow mode with human review.', 'After the core is stable'],
    ['3', 'Network', 'Formal NIRA verification, consented FHIR exchange, prescription safety rules and pharmacy price portal.', 'Requires formal agreements'],
    ['4', 'Research & scale', 'Research-only clinical AI, native mobile and multi-district expansion after validation.', 'Ongoing'],
  ];
  return (
    <SiteLayout
      active="roadmap"
      eyebrow="05 · Roadmap"
      title="Built in gates, not a big bang."
      subtitle="Each phase has an exit gate. We do not start the next phase until the current one is proven with the pilot facility."
    >
      <div className="space-y-3">
        {phases.map(([num, title, body, status]) => (
          <GlassCard key={num} className="flex flex-wrap items-start gap-4 sm:flex-nowrap">
            <span className="font-editorial w-10 shrink-0 text-headline-md italic text-[#F2B544]">{num}</span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-title-md">{title}</h2>
              <p className="mt-1 text-body-md text-white/65">{body}</p>
            </div>
            <span className={`shrink-0 rounded-full border px-3 py-1 text-label-sm font-bold uppercase tracking-wide ${num === '1' ? 'border-emerald-300/40 bg-emerald-400/15 text-emerald-100' : 'border-white/20 bg-white/10 text-white/60'}`}>
              {status}
            </span>
          </GlassCard>
        ))}
      </div>
      <p className="mt-5 text-body-sm text-white/55">Phase 1 deliberately does not depend on AI, live NIRA verification, nationwide data exchange or a multi-facility rollout.</p>
      <NextLink hash="#/safety" label="See safety and privacy commitments" />
    </SiteLayout>
  );
}

export function SafetyPage() {
  const items = [
    { icon: WifiOff, title: 'Core work survives outages', body: 'Registration, booking, triage, consultation and dispensing never depend on AI or continuous cloud access. A local facility edge server syncs asynchronously.' },
    { icon: Stethoscope, title: 'Human clinical authority', body: 'AI output is a suggestion. Nurses confirm triage, doctors edit and sign notes, and pharmacists perform final dispensing checks.' },
    { icon: LockKeyhole, title: 'Consent-led sharing', body: 'Scope, authorised facilities, capture time and revocation are stored. Records are never automatically visible across facilities.' },
    { icon: ScrollText, title: 'Immutable audit trail', body: 'Access, creation, edits, exports, signing and permission changes are logged with actor, timestamp and device context.' },
    { icon: ShieldCheck, title: 'Governance before release', body: 'DPIA, PDPO registration, a designated DPO, encryption, retention, correction, breach response and recovery procedures are release requirements.' },
    { icon: FlaskConical, title: 'Assistive AI under evaluation', body: 'Before clinical release: expert benchmarking, fairness audits, 60 days of silent shadow mode, override review and an administrator kill switch.' },
  ];
  return (
    <SiteLayout
      active="safety"
      eyebrow="06 · Safety & privacy"
      title="Trust is a feature, not an afterthought."
      subtitle="Medical information is highly sensitive. These are the non-negotiables built into the platform and its release gates."
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map(({ icon: Icon, title, body }) => (
          <GlassCard key={title}>
            <span className="grid h-10 w-10 place-items-center rounded-xl border border-white/20 bg-white/10"><Icon size={18} /></span>
            <h2 className="mt-4 font-display text-title-md">{title}</h2>
            <p className="mt-2 text-body-md text-white/65">{body}</p>
          </GlassCard>
        ))}
      </div>
      <div className="mt-6 rounded-2xl border border-white/15 bg-white/[0.06] p-5 text-body-md text-white/70">
        <strong className="text-white">Regulatory integrations are conditional.</strong> NIRA verification, NDA register access, MoH alignment, PDPO obligations and FHIR exchange require formal engagement, permissions and agreements. Nothing in this demo simulates official verification or approval. Patient health data is never sold, commercialised or monetised.
      </div>
      <NextLink hash="#/contact" label="Get involved" />
    </SiteLayout>
  );
}

export function ContactPage() {
  return (
    <SiteLayout
      active="contact"
      eyebrow="07 · Get involved"
      title="Help us prove it at one facility first."
      subtitle="We are looking for a small number of committed partners for a tightly scoped pilot — not a nationwide rollout."
    >
      <div className="grid gap-5 lg:grid-cols-3">
        {[
          { icon: Activity, title: 'Pilot facility', body: 'One facility and one outpatient department willing to co-design and test the daily workflow with us.' },
          { icon: Stethoscope, title: 'Clinical advisers', body: 'Nurse, doctor and pharmacist advisers to validate triage logic, note workflows and dispensing steps.' },
          { icon: ShieldCheck, title: 'Governance partners', body: 'Data protection and legal guidance for DPIA, consent, retention and regulatory engagement.' },
        ].map(({ icon: Icon, title, body }) => (
          <GlassCard key={title}>
            <span className="grid h-10 w-10 place-items-center rounded-xl border border-white/20 bg-white/10"><Icon size={18} /></span>
            <h2 className="mt-4 font-display text-title-md">{title}</h2>
            <p className="mt-2 text-body-md text-white/65">{body}</p>
          </GlassCard>
        ))}
      </div>

      <GlassCard className="mt-6">
        <h2 className="font-display text-title-lg">Explore the prototype now</h2>
        <p className="mt-2 max-w-2xl text-body-md text-white/65">
          The Phase 1 MVP is interactive with sample data. Choose a role to walk through booking, check-in, triage, consultation, dispensing and the audit trail.
        </p>
        <a href="#/workspaces" className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#F2B544] px-5 py-3 text-sm font-bold text-[#172B36] transition hover:brightness-105">
          Choose your workspace <ArrowRight size={16} />
        </a>
      </GlassCard>
      <p className="mt-5 text-body-sm text-white/55">Formal contact channels and named leads are established during the governance workstream. No real patient data is used in this demo.</p>
    </SiteLayout>
  );
}
