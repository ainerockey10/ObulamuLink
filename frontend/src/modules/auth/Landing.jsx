import React from 'react';
import {
  Activity, ArrowRight, CalendarCheck2, HeartPulse, LockKeyhole, Pill,
  ShieldCheck, Stethoscope,
} from 'lucide-react';
import HeroSlider from './HeroSlider';

const steps = [
  ['01', 'Book', 'A real slot from a clinician roster.'],
  ['02', 'Check in', 'Identity recorded, queue token issued.'],
  ['03', 'Triage', 'Vitals captured and urgency confirmed.'],
  ['04', 'Consult', 'History reviewed, SOAP note signed.'],
  ['05', 'Prescribe', 'Electronic order sent to pharmacy.'],
  ['06', 'Dispense', 'Medicines verified and released.'],
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-brand-deep font-sans text-white">
      {/* Top navigation — workspace entry lives in the top-right corner */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-brand-deep/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-5 py-4 sm:px-8 lg:px-12">
          <a href="#/" className="flex items-center gap-3" aria-label="ObulamuLink home">
            <span className="grid h-11 w-11 place-items-center rounded-xl border border-white/20 bg-white/15 backdrop-blur">
              <Activity size={23} strokeWidth={2.4} />
            </span>
            <span>
              <span className="block font-display text-lg font-extrabold tracking-tight">Obulamu<span className="text-mint">Link</span></span>
              <span className="block text-[10px] font-medium uppercase tracking-[0.2em] text-white/50">Health · Connection · Dignity</span>
            </span>
          </a>

          <div className="flex items-center gap-4">
            <span className="hidden text-[11px] text-white/45 md:block">Phase 1 · Deterministic core</span>
            <a
              href="#/workspaces"
              className="group inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-5 py-2.5 text-[13px] font-semibold shadow-lg backdrop-blur-md transition hover:bg-white hover:text-brand-deep sm:text-sm"
            >
              Choose your workspace
              <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
            </a>
          </div>
        </div>
      </header>

      {/* Hero — two equal parts: words with the slider controls, and the full picture */}
      <main>
        <HeroSlider />

        {/* How care flows */}
        <section className="border-t border-white/10 bg-[#063f47]/50">
          <div className="mx-auto max-w-[1440px] px-5 py-12 sm:px-8 lg:px-12">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#F2B544]">One connected journey</p>
                <h2 className="mt-1 font-display text-[24px] font-extrabold tracking-tight sm:text-[28px]">From arrival to medicine, in six steps.</h2>
              </div>
              <p className="max-w-md text-[12px] leading-relaxed text-white/60">
                Built for real outpatient conditions: low bandwidth, shared devices, and emergencies that cannot wait for paperwork.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              {steps.map(([num, title, body]) => (
                <div key={num} className="rounded-2xl border border-white/15 bg-white/[0.07] p-4 backdrop-blur-md">
                  <span className="font-editorial text-[20px] italic text-[#F2B544]">{num}</span>
                  <p className="mt-1 font-display text-sm font-bold">{title}</p>
                  <p className="mt-1 text-[11px] leading-snug text-white/60">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Principles */}
        <section className="border-t border-white/10">
          <div className="mx-auto grid max-w-[1440px] gap-4 px-5 py-12 sm:px-8 md:grid-cols-3 lg:px-12">
            {[
              { icon: ShieldCheck, title: 'No NIN, no problem', body: 'A temporary facility ID gets anyone seen immediately. Emergency care is never delayed by missing documents.' },
              { icon: HeartPulse, title: 'Human clinical authority', body: 'Nurses, doctors and pharmacists decide. AI is an assistant, never the one who signs a clinical decision.' },
              { icon: LockKeyhole, title: 'Consent-led sharing', body: 'Records are only visible across facilities with explicit, granular and revocable patient consent.' },
            ].map(({ icon: Icon, title, body }) => (
              <div key={title} className="rounded-2xl border border-white/15 bg-white/[0.06] p-5 backdrop-blur-md">
                <span className="grid h-10 w-10 place-items-center rounded-xl border border-white/20 bg-white/10"><Icon size={18} /></span>
                <p className="mt-3 font-display text-[15px] font-bold">{title}</p>
                <p className="mt-1.5 text-[12px] leading-relaxed text-white/65">{body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Footer CTA */}
        <section className="border-t border-white/10 bg-[#042a30]">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-5 px-5 py-9 sm:px-8 lg:px-12">
            <div>
              <p className="font-display text-lg font-bold">Ready to step into the platform?</p>
              <p className="mt-1 text-[12px] text-white/60">Pick a role to explore its workspace with sample data.</p>
            </div>
            <a
              href="#/workspaces"
              className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-bold text-brand-deep transition hover:bg-mint"
            >
              Choose your workspace <ArrowRight size={17} />
            </a>
          </div>
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 border-t border-white/10 px-5 py-5 text-[11px] text-white/45 sm:px-8 lg:px-12">
            <span>ObulamuLink · Health · Connection · Dignity</span>
            <span className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5"><CalendarCheck2 size={13} /> Booking</span>
              <span className="inline-flex items-center gap-1.5"><Stethoscope size={13} /> Triage & consult</span>
              <span className="inline-flex items-center gap-1.5"><Pill size={13} /> Pharmacy</span>
            </span>
          </div>
        </section>
      </main>
    </div>
  );
}
