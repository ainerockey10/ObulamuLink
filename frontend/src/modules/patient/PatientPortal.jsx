import React, { useMemo, useState } from 'react';
import {
  Activity, AlertTriangle, ArrowRight, CalendarDays, CalendarPlus, CheckCircle2,
  ClipboardList, FileHeart, FlaskConical, HeartPulse, MapPin, Pill, ShieldCheck,
  Smartphone, Users,
} from 'lucide-react';
import { useApp } from '../../store/AppStore';
import { ageFromDob, classNames, formatDate, formatTime, maskNin, uid } from '../../lib/utils';
import { Button, Callout, Card, EmptyState, Field, Modal, SectionHeader, Select, StatusChip, StatCard, Th, Td, Tr, TableShell, UrgencyChip } from '../../components/ui';
import { BookingForm, MedicinePriceTable } from '../shared';

const journey = [
  ['Book', 'Choose a clinician and slot'], ['Check in', 'Reception verifies identity'],
  ['Triage', 'Vitals and symptoms'], ['Consult', 'Doctor reviews and notes'],
  ['Prescription', 'Sent to pharmacy'], ['Dispense', 'Collect your medicines'],
];

export default function PatientPortal({ view, onNavigate }) {
  const { state, dispatch } = useApp();
  const patient = state.patients.find((p) => p.id === 'pat_nakato');
  const [newConsent, setNewConsent] = useState(false);
  const [consentForm, setConsentForm] = useState({ scope: 'Internal-Facility-Only', facilities: ['fac_nakawa'] });

  const myAppointments = state.appointments.filter((a) => a.patientId === patient.id)
    .sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`));
  const myEncounters = state.encounters.filter((e) => e.patientId === patient.id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const myLabs = state.labOrders.filter((o) => o.patientId === patient.id);
  const myConsents = state.consents.filter((c) => c.patientId === patient.id);
  const upcoming = myAppointments.filter((a) => !['Completed', 'Cancelled', 'No-Show'].includes(a.status));

  if (view === 'home') {
    return (
      <div className="space-y-6">
        <div className="relative overflow-hidden rounded-xl bg-brand-deep px-6 py-8 text-white sm:px-8">
          <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-brand/50 blur-2xl" />
          <div className="relative flex flex-wrap items-center justify-between gap-6">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-mint/80">Welcome, {patient.name.split(' ')[0]}</p>
              <h1 className="mt-2 !text-[28px] !font-extrabold">Your care, connected.</h1>
              <p className="mt-2 text-sm text-white/75">Book a visit, check your results, find medicines and manage who can see your records — all in one place.</p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Button variant="soft" onClick={() => onNavigate?.('book')} className="!bg-white !text-brand-deep hover:!bg-mint">
                  <CalendarPlus size={16} /> Book appointment
                </Button>
                <Button variant="ghost" className="!border-white/30 !bg-white/10 !text-white hover:!bg-white/20" onClick={() => onNavigate?.('book')}>
                  Assisted booking
                </Button>
              </div>
            </div>
            <div className="w-full max-w-xs rounded-xl border border-white/15 bg-white/10 p-4 backdrop-blur">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-white/60">Your identity status</p>
              <p className="mt-2 flex items-center gap-2 text-sm font-bold"><ShieldCheck size={16} /> {patient.ninStatus}</p>
              <p className="mt-1 text-[11px] text-white/65">NIN {maskNin(patient.nin)} · internal UUID {patient.id}</p>
              <p className="mt-3 border-t border-white/15 pt-3 text-[11px] text-white/65">Even without a NIN, care is never delayed — a temporary ID works just as well.</p>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Upcoming appointments" value={upcoming.length} icon={CalendarDays} tone="brand" />
          <StatCard label="Past encounters" value={myEncounters.length} icon={FileHeart} tone="success" />
          <StatCard label="Active consents" value={myConsents.filter((c) => !c.revocationAt).length} icon={ShieldCheck} tone="amber" />
        </div>

        <Card className="p-5">
          <SectionHeader title="Your care journey" subtitle="Nine connected steps — designed around you, not paperwork." />
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {journey.map(([title, sub], i) => (
              <div key={title} className="rounded-lg border border-line bg-canvas/50 p-3">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-mint text-xs font-bold text-brand-deep">{i + 1}</span>
                <p className="mt-2 text-sm font-bold text-ink">{title}</p>
                <p className="mt-0.5 text-[11px] leading-snug text-muted">{sub}</p>
              </div>
            ))}
          </div>
        </Card>

        <Callout tone="warning" icon={AlertTriangle} title="Emergency care is never delayed">
          If you arrive without identification, reception will issue a temporary facility ID immediately. Your treatment comes first.
        </Callout>
      </div>
    );
  }

  if (view === 'book') {
    return (
      <div className="space-y-5">
        <SectionHeader title="Book an appointment" subtitle="Slots follow the clinician duty roster. You'll receive an SMS confirmation." />
        <Card className="p-5"><BookingForm defaultPatientId={patient.id} /></Card>
      </div>
    );
  }

  if (view === 'appointments') {
    return (
      <div className="space-y-5">
        <SectionHeader title="My appointments" subtitle="Upcoming and past visits." action={<Button onClick={() => onNavigate?.('book')}><CalendarPlus size={16} /> New appointment</Button>} />
        {myAppointments.length === 0 ? (
          <Card><EmptyState icon={CalendarDays} title="No appointments yet" description="Book your first visit to get started." /></Card>
        ) : (
          <TableShell>
            <thead><tr><Th>Date & time</Th><Th>Specialty</Th><Th>Clinician</Th><Th>Status</Th><Th>SMS</Th><Th /></tr></thead>
            <tbody>
              {myAppointments.map((a) => {
                const clinician = state.users.find((u) => u.id === a.clinicianId);
                return (
                  <Tr key={a.id}>
                    <Td><span className="font-semibold">{formatDate(a.date, { weekday: 'short' })}</span><span className="block text-[11px] text-muted">{a.time}</span></Td>
                    <Td className="text-sm">{a.specialty}</Td>
                    <Td className="text-sm">{clinician?.name}</Td>
                    <Td><StatusChip status={a.status} /></Td>
                    <Td><StatusChip status={a.smsStatus === 'Delivered' ? 'Completed' : 'Pending'} label={a.smsStatus} /></Td>
                    <Td>
                      {!['Completed', 'Cancelled'].includes(a.status) && (
                        <Button size="sm" variant="ghost" className="!text-emergency" onClick={() => dispatch({ type: 'CANCEL_APPOINTMENT', payload: { id: a.id } })}>Cancel</Button>
                      )}
                    </Td>
                  </Tr>
                );
              })}
            </tbody>
          </TableShell>
        )}
      </div>
    );
  }

  if (view === 'records') {
    return (
      <div className="space-y-5">
        <SectionHeader title="My health records" subtitle="A chronological summary of your encounters, written and signed by your clinicians." />
        {myEncounters.length === 0 ? (
          <Card><EmptyState icon={FileHeart} title="No encounters recorded yet" /></Card>
        ) : (
          <div className="space-y-4">
            {myEncounters.map((e) => (
              <Card key={e.id} className="p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-ink">{formatDate(e.createdAt)} · {e.soap.assessment || 'Clinical encounter'}</p>
                    <p className="text-[11px] text-muted">Recorded at {state.facility.name} · source: encounter {e.id}</p>
                  </div>
                  <div className="flex items-center gap-2"><UrgencyChip urgency={e.urgency} /><StatusChip status={e.status} /></div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    ['Temperature', `${e.vitals.temperature} °C`], ['Blood pressure', `${e.vitals.bpSystolic}/${e.vitals.bpDiastolic}`],
                    ['Pulse', `${e.vitals.pulse} bpm`], ['SpO₂ / Weight', `${e.vitals.spo2}% · ${e.vitals.weight}kg`],
                  ].map(([k, v]) => (
                    <div key={k} className="rounded-lg bg-canvas/70 px-3 py-2"><p className="text-[10px] uppercase tracking-wide text-muted">{k}</p><p className="text-sm font-bold">{v}</p></div>
                  ))}
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {['subjective', 'objective', 'assessment', 'plan'].map((k) => (
                    <div key={k}><p className="label">{k}</p><p className="text-sm text-ink/90">{e.soap[k] || '—'}</p></div>
                  ))}
                </div>
                {e.signedAt && <p className="mt-4 flex items-center gap-1.5 text-[11px] text-care-green"><CheckCircle2 size={13} /> Digitally signed {formatDate(e.signedAt)} at {formatTime(e.signedAt)}</p>}
              </Card>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (view === 'results') {
    return (
      <div className="space-y-5">
        <SectionHeader title="Lab results" subtitle="Results are shown with their reference ranges and verification time." />
        {myLabs.length === 0 ? <Card><EmptyState icon={FlaskConical} title="No lab results yet" /></Card> : (
          <TableShell>
            <thead><tr><Th>Test</Th><Th>Ordered</Th><Th>Result</Th><Th>Reference range</Th><Th>Verified</Th></tr></thead>
            <tbody>
              {myLabs.map((o) => (
                <Tr key={o.id}>
                  <Td className="font-semibold">{o.testCode}</Td>
                  <Td className="text-sm text-muted">{formatDate(o.createdAt)}</Td>
                  <Td className="text-sm">{o.result || <StatusChip status="Pending" />}</Td>
                  <Td className="text-sm text-muted">{o.referenceRange || '—'}</Td>
                  <Td className="text-xs">{o.verifiedAt ? formatDate(o.verifiedAt) : 'Pending'}</Td>
                </Tr>
              ))}
            </tbody>
          </TableShell>
        )}
      </div>
    );
  }

  if (view === 'medicines') {
    return (
      <div className="space-y-5">
        <SectionHeader title="Medicines & pharmacy prices" subtitle="Transparent, timestamped stock and price information from licensed pharmacies." />
        <MedicinePriceTable />
      </div>
    );
  }

  if (view === 'consent') {
    const saveConsent = (e) => {
      e.preventDefault();
      dispatch({ type: 'CAPTURE_CONSENT', payload: { consent: {
        id: uid('cons'), patientId: patient.id, scope: consentForm.scope,
        authorisedFacilities: consentForm.facilities, capturedAt: new Date().toISOString(),
        capturedBy: 'u_patient', signatureIndicator: 'Patient portal confirmation', revocationAt: null,
      } } });
      setNewConsent(false);
    };
    return (
      <div className="space-y-5">
        <SectionHeader title="Consent & privacy" subtitle="You decide who can see your records. Sharing is never automatic." action={<Button onClick={() => setNewConsent(true)}>Add sharing consent</Button>} />
        <Callout tone="info" icon={ShieldCheck} title="Granular, revocable permission">
          Each consent records the scope, the specific facilities, when it was captured, and how it was confirmed. You can revoke it at any time.
        </Callout>
        {myConsents.length === 0 ? <Card><EmptyState icon={ShieldCheck} title="No consent records" /></Card> : (
          <TableShell>
            <thead><tr><Th>Scope</Th><Th>Authorised facilities</Th><Th>Captured</Th><Th>Status</Th><Th /></tr></thead>
            <tbody>
              {myConsents.map((c) => (
                <Tr key={c.id}>
                  <Td className="font-semibold">{c.scope}</Td>
                  <Td className="text-sm text-muted">{c.authorisedFacilities.join(', ')}</Td>
                  <Td className="text-sm text-muted">{formatDate(c.capturedAt)}</Td>
                  <Td><StatusChip status={c.revocationAt ? 'Revoked' : 'Active'} /></Td>
                  <Td>{!c.revocationAt && <Button size="sm" variant="ghost" className="!text-emergency" onClick={() => dispatch({ type: 'REVOKE_CONSENT', payload: { id: c.id } })}>Revoke</Button>}</Td>
                </Tr>
              ))}
            </tbody>
          </TableShell>
        )}

        <Modal open={newConsent} onClose={() => setNewConsent(false)} title="Add sharing consent">
          <form onSubmit={saveConsent} className="grid gap-4">
            <Field label="Sharing scope" required>
              <Select value={consentForm.scope} onChange={(e) => setConsentForm({ ...consentForm, scope: e.target.value })}>
                <option value="Internal-Facility-Only">Internal facility only</option>
                <option value="Enrolled-Network">Enrolled network facilities</option>
                <option value="Referral-Specific">Specific referral</option>
              </Select>
            </Field>
            <Field label="Authorised facilities" hint="In a live deployment this list is validated against participating, approved facilities.">
              <Select multiple value={consentForm.facilities} onChange={(e) => setConsentForm({ ...consentForm, facilities: [...e.target.selectedOptions].map((o) => o.value) })} className="min-h-[110px]">
                <option value="fac_nakawa">Nakawa Health Centre IV</option>
                <option value="fac_kisenyi">Kisenyi Health Centre IV</option>
                <option value="fac_mulago">Mulago National Referral Hospital</option>
              </Select>
            </Field>
            <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setNewConsent(false)}>Cancel</Button><Button type="submit">Capture consent</Button></div>
          </form>
        </Modal>
      </div>
    );
  }

  // help
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card className="p-5">
        <SectionHeader title="How ObulamuLink works" />
        <div className="space-y-3 text-sm text-ink/85">
          <p><strong>Book</strong> online or by phone at reception. Choose a specialty, clinician and free slot.</p>
          <p><strong>Check in</strong> at reception — bring any ID you have, but it is not required for emergency care.</p>
          <p><strong>Triage</strong> records your vitals and how urgent your condition is.</p>
          <p><strong>Consult</strong> with the doctor who reviews your history before writing new notes.</p>
          <p><strong>Collect</strong> your medicine from the dispensary or a participating community pharmacy.</p>
        </div>
      </Card>
      <div className="space-y-5">
        <Callout tone="emergency" icon={AlertTriangle} title="In an emergency">
          Go straight to the emergency department. No ID, no registration and no paperwork will delay your care.
        </Callout>
        <Card className="p-5">
          <div className="flex items-center gap-3"><Smartphone size={20} className="text-brand" /><h3>Phone & basic-phone access</h3></div>
          <p className="mt-2 text-sm text-muted">Reminders arrive by SMS. In later phases, USSD shortcodes will allow price checks and booking on basic phones.</p>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-3"><MapPin size={20} className="text-brand" /><h3>Your facility</h3></div>
          <p className="mt-2 text-sm text-muted">{state.facility.name}<br />{state.facility.department}<br />{state.facility.district}</p>
        </Card>
      </div>
    </div>
  );
}
