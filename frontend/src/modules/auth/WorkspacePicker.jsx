import React from 'react';
import {
  Activity, ArrowLeft, ArrowRight, CalendarDays, HeartPulse, LockKeyhole,
  Pill, ShieldCheck, Stethoscope, UserCog, Users,
} from 'lucide-react';
import { useApp } from '../../store/AppStore';
import { Card } from '../../components/ui';

const roleMeta = {
  Patient: { icon: HeartPulse, description: 'Book visits, view your records and medicines.', tone: 'text-brand bg-mint' },
  Receptionist: { icon: Users, description: 'Register patients, capture consent, check in.', tone: 'text-sky-700 bg-sky-50' },
  'Triage Nurse': { icon: Activity, description: 'Record vitals and confirm urgency.', tone: 'text-amber-800 bg-amber-50' },
  Doctor: { icon: Stethoscope, description: 'Review history, consult and prescribe.', tone: 'text-care-green bg-emerald-50' },
  Pharmacist: { icon: Pill, description: 'Verify prescriptions and dispense.', tone: 'text-brand-deep bg-mint' },
  Administrator: { icon: UserCog, description: 'Configure facility, rosters and audit.', tone: 'text-muted bg-canvas' },
};

export default function WorkspacePicker() {
  const { state, dispatch } = useApp();
  const roles = [...new Set(state.users.map((u) => u.role))];

  const enter = (userId) => {
    // Return to the landing page in the URL so signing out brings the user home.
    window.location.hash = '#/';
    dispatch({ type: 'LOGIN', payload: { userId } });
  };

  return (
    <div className="min-h-screen bg-canvas font-sans">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <a href="#/" className="flex items-center gap-3" aria-label="Back to ObulamuLink home">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand text-white"><Activity size={20} /></span>
            <span>
              <span className="block font-display text-base font-extrabold tracking-tight text-ink">Obulamu<span className="text-brand">Link</span></span>
              <span className="block text-[10px] font-medium uppercase tracking-widest text-muted">Outpatient care · MVP</span>
            </span>
          </a>
          <a href="#/" className="inline-flex items-center gap-2 rounded-lg border border-line px-3.5 py-2 text-xs font-semibold text-muted transition hover:bg-mint hover:text-brand-deep">
            <ArrowLeft size={15} /> Back to landing page
          </a>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1200px] px-5 py-12 sm:px-8 sm:py-16">
        <div className="mb-9 max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-mint px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-brand-deep">
            <ShieldCheck size={13} /> Role-based access
          </span>
          <h1 className="mt-4 font-display text-[30px] font-extrabold tracking-tight text-ink sm:text-[36px]">Choose your workspace</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Select a role to enter the demo. Navigation is role-aware — you only see the modules you are authorised to use.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {roles.map((role) => {
            const user = state.users.find((u) => u.role === role);
            const meta = roleMeta[role] || { icon: Users, description: '', tone: 'bg-mint text-brand' };
            const Icon = meta.icon;
            return (
              <button key={role} onClick={() => enter(user.id)}>
                <Card className="group h-full p-5 text-left transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-lg">
                  <div className="flex items-start gap-3">
                    <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${meta.tone}`}><Icon size={20} /></span>
                    <div className="min-w-0 flex-1">
                      <p className="font-display font-bold text-ink">{role}</p>
                      <p className="mt-1 text-xs leading-snug text-muted">{meta.description}</p>
                    </div>
                  </div>
                  <p className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-semibold text-brand group-hover:underline">
                    Enter workspace <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
                  </p>
                </Card>
              </button>
            );
          })}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface px-5 py-4 text-[11px] text-muted">
          <span className="flex items-center gap-2"><LockKeyhole size={14} /> Demo uses local sample data only — no real patient information.</span>
          <span className="flex items-center gap-2"><CalendarDays size={14} /> Build 0.1.0-mvp</span>
        </div>
      </main>
    </div>
  );
}
