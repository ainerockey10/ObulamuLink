import React from 'react';
import { HeartPulse, LockKeyhole, ShieldCheck } from 'lucide-react';
import HeroSlider from './HeroSlider';
import { SiteFooter, SiteHeader } from './site/SiteChrome';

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
      <SiteHeader />

      {/* Hero — two equal parts: words with the slider controls, and the full picture */}
      <main>
        <HeroSlider />

        {/* How care flows */}
        <section className="border-t border-white/10 bg-[#063f47]/50">
          <div className="mx-auto max-w-[1440px] px-5 py-12 sm:px-8 lg:px-12">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-label-sm font-bold uppercase tracking-[0.22em] text-[#F2B544]">One connected journey</p>
                <h2 className="mt-1 font-display text-headline-sm font-bold sm:text-headline-md">From arrival to medicine, in six steps.</h2>
              </div>
              <p className="max-w-md text-body-sm leading-relaxed text-white/60">
                Built for real outpatient conditions: low bandwidth, shared devices, and emergencies that cannot wait for paperwork.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              {steps.map(([num, title, body]) => (
                <div key={num} className="rounded-2xl border border-white/15 bg-white/[0.07] p-4 ">
                  <span className="font-editorial text-title-lg italic text-[#F2B544]">{num}</span>
                  <p className="mt-1 font-display text-sm font-bold">{title}</p>
                  <p className="mt-1 text-label-md leading-snug text-white/60">{body}</p>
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
              <div key={title} className="rounded-2xl border border-white/15 bg-white/[0.06] p-5 ">
                <span className="grid h-10 w-10 place-items-center rounded-xl border border-white/20 bg-white/10"><Icon size={18} /></span>
                <p className="mt-3 font-display text-title-md">{title}</p>
                <p className="mt-1.5 text-body-sm leading-relaxed text-white/65">{body}</p>
              </div>
            ))}
          </div>
        </section>

        <SiteFooter />
      </main>
    </div>
  );
}
