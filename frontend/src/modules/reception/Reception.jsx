import React, { useMemo, useState } from 'react';
import {
  AlertTriangle, CalendarCheck2, CalendarDays, CheckCircle2, ClipboardList,
  ListOrdered, Plus, Search, ShieldCheck, UserPlus, Users,
} from 'lucide-react';
import { useApp } from '../../store/AppStore';
import { ageFromDob, classNames, formatDate, formatTime, todayISODate, uid } from '../../lib/utils';
import { Button, Callout, Card, EmptyState, Field, Input, Modal, SectionHeader, Select, StatusChip, StatCard, TableShell, Td, Textarea, Th, Tr } from '../../components/ui';
import { BookingForm, PatientSearch } from '../shared';

const emptyPatient = {
  name: '', dob: '', sex: 'Female', phone: '', address: '', allergies: 'None known',
  nextOfKin: '', ninStatus: 'Unverified', nin: '',
};

export default function Reception({ view, onNavigate }) {
  const { state, dispatch } = useApp();
  const [showRegister, setShowRegister] = useState(false);
  const [showBook, setShowBook] = useState(false);
  const [form, setForm] = useState(emptyPatient);
  const [consent, setConsent] = useState({ capture: true, scope: 'Internal-Facility-Only', facilities: ['fac_nakawa'] });
  const [selectedPatient, setSelectedPatient] = useState(null);

  const today = todayISODate();
  const todayAppts = state.appointments.filter((a) => a.date === today);
  const checkedIn = todayAppts.filter((a) => a.status !== 'Booked').length;
  const waiting = state.queueTickets.filter((t) => t.status === 'Waiting').length;
  const walkIns = state.patients.filter((p) => p.ninStatus === 'Temporary-ID').length;

  const openRegister = (emergency = false) => {
    setForm(emergency ? { ...emptyPatient, ninStatus: 'Temporary-ID', allergies: 'None known' } : emptyPatient);
    setConsent({ capture: !emergency, scope: 'Internal-Facility-Only', facilities: ['fac_nakawa'] });
    setShowRegister(true);
  };

  const register = (e) => {
    e.preventDefault();
    const tempCount = state.patients.filter((p) => p.tempId).length;
    const patient = {
      id: uid('pat'), name: form.name, dob: form.dob, sex: form.sex, phone: form.phone,
      address: form.address, allergies: form.allergies, nextOfKin: form.nextOfKin,
      nin: form.ninStatus === 'Unverified' ? form.nin || null : null,
      ninStatus: form.ninStatus,
      tempId: form.ninStatus === 'Temporary-ID' ? `TID-NKW-${2401 + tempCount}` : null,
      createdAt: new Date().toISOString(), createdBy: state.currentUser,
    };
    const consentRecord = consent.capture ? {
      id: uid('cons'), patientId: patient.id, scope: consent.scope,
      authorisedFacilities: consent.facilities, capturedAt: new Date().toISOString(),
      capturedBy: state.currentUser, signatureIndicator: 'Signature captured on tablet', revocationAt: null,
    } : null;
    dispatch({ type: 'REGISTER_PATIENT', payload: { patient, consent: consentRecord } });
    setShowRegister(false);
    setSelectedPatient(patient);
  };

  const patientName = (id) => state.patients.find((p) => p.id === id)?.name || 'Unknown patient';
  const clinicianName = (id) => state.users.find((u) => u.id === id)?.name || '—';

  if (view === 'overview') {
    return (
      <div className="space-y-6">
        <SectionHeader
          title="Reception overview"
          subtitle={`${formatDate(today, { weekday: 'long' })} · ${state.facility.department}`}
          action={<div className="flex flex-wrap gap-2">
            <Button variant="ghost" onClick={() => openRegister(true)}><AlertTriangle size={15} className="text-emergency" /> Emergency temporary registration</Button>
            <Button onClick={() => openRegister(false)}><UserPlus size={16} /> Register new patient</Button>
          </div>}
        />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Today's appointments" value={todayAppts.length} icon={CalendarDays} />
          <StatCard label="Checked in" value={checkedIn} icon={CalendarCheck2} tone="success" />
          <StatCard label="Currently waiting" value={waiting} icon={ListOrdered} tone="amber" />
          <StatCard label="Temporary IDs on file" value={walkIns} icon={Users} tone="neutral" hint="Children, foreigners, undocumented" />
        </div>

        <Callout tone="info" icon={ShieldCheck} title="No NIN, no problem">
          Record a typed NIN as Unverified, or issue a temporary facility ID immediately. NIRA verification is only shown after formal integration is approved.
        </Callout>

        <Card className="p-5">
          <SectionHeader title="Today's appointments" subtitle="Fast check-in creates a queue ticket and sends an SMS." action={<Button size="sm" variant="soft" onClick={() => setShowBook(true)}><Plus size={15} /> Assisted booking</Button>} />
          {todayAppts.length === 0 ? <EmptyState icon={CalendarDays} title="No appointments today" /> : (
            <TableShell className="border-0 shadow-none">
              <thead><tr><Th>Time</Th><Th>Patient</Th><Th>Identity</Th><Th>Specialty / clinician</Th><Th>Status</Th><Th /></tr></thead>
              <tbody>
                {todayAppts.sort((a, b) => a.time.localeCompare(b.time)).map((a) => {
                  const p = state.patients.find((x) => x.id === a.patientId);
                  return (
                    <Tr key={a.id}>
                      <Td className="font-bold">{a.time}</Td>
                      <Td><span className="font-semibold">{patientName(a.patientId)}</span><span className="block text-[11px] text-muted">{p?.phone}</span></Td>
                      <Td><StatusChip status={p?.ninStatus} /></Td>
                      <Td className="text-sm">{a.specialty}<span className="block text-[11px] text-muted">{clinicianName(a.clinicianId)}</span></Td>
                      <Td><StatusChip status={a.status} /></Td>
                      <Td>{a.status === 'Booked' && <Button size="sm" onClick={() => dispatch({ type: 'CHECK_IN', payload: { id: a.id } })}>Check in</Button>}</Td>
                    </Tr>
                  );
                })}
              </tbody>
            </TableShell>
          )}
        </Card>

        <Modal open={showBook} onClose={() => setShowBook(false)} title="Assisted appointment booking" subtitle="Book on behalf of a patient, walk-in or phone caller.">
          <BookingForm onDone={() => setShowBook(false)} />
        </Modal>
        <RegisterModal open={showRegister} onClose={() => setShowRegister(false)} form={form} setForm={setForm} consent={consent} setConsent={setConsent} register={register} emergency={form.ninStatus === 'Temporary-ID'} />
      </div>
    );
  }

  if (view === 'registration') {
    return (
      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          <SectionHeader title="Patient registration" subtitle="Search for an existing patient first to avoid duplicate records." action={<Button onClick={() => openRegister(false)}><UserPlus size={16} /> Register new patient</Button>} />
          <Card className="p-5">
            <PatientSearch onSelect={setSelectedPatient} />
            {selectedPatient && (
              <div className="mt-4 rounded-lg border border-brand/20 bg-mint/50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-bold">{selectedPatient.name}</p>
                    <p className="text-xs text-muted">{ageFromDob(selectedPatient.dob)} · {selectedPatient.phone} · {selectedPatient.address}</p>
                  </div>
                  <StatusChip status={selectedPatient.ninStatus} />
                </div>
                <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                  <p><span className="font-semibold">Allergies:</span> {selectedPatient.allergies}</p>
                  <p><span className="font-semibold">Next of kin:</span> {selectedPatient.nextOfKin}</p>
                  <p><span className="font-semibold">Temporary ID:</span> {selectedPatient.tempId || '—'}</p>
                  <p><span className="font-semibold">Registered:</span> {formatDate(selectedPatient.createdAt)}</p>
                </div>
              </div>
            )}
          </Card>
          <Callout tone="warning" icon={AlertTriangle} title="Duplicate detection">
            Search by name, phone, NIN and temporary ID before creating a new record. Linking a later verified identity is an auditable process.
          </Callout>
        </div>
        <Card className="p-5">
          <h3>Identity policy</h3>
          <ul className="mt-3 space-y-3 text-sm text-ink/80">
            <li className="flex gap-2"><ShieldCheck size={16} className="mt-0.5 shrink-0 text-brand" /> Internal UUID is the stable patient identifier — never the NIN.</li>
            <li className="flex gap-2"><ShieldCheck size={16} className="mt-0.5 shrink-0 text-brand" /> NIN is nullable, encrypted at rest and never the sole key.</li>
            <li className="flex gap-2"><AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-600" /> Typed NIN stays <strong>Unverified</strong> until formal NIRA integration.</li>
            <li className="flex gap-2"><ShieldCheck size={16} className="mt-0.5 shrink-0 text-brand" /> Temporary IDs serve children, foreigners and undocumented patients.</li>
          </ul>
        </Card>
        <RegisterModal open={showRegister} onClose={() => setShowRegister(false)} form={form} setForm={setForm} consent={consent} setConsent={setConsent} register={register} emergency={form.ninStatus === 'Temporary-ID'} />
      </div>
    );
  }

  if (view === 'appointments') {
    return (
      <div className="space-y-5">
        <SectionHeader title="Appointments" subtitle="All bookings across today and upcoming days." action={<Button onClick={() => setShowBook(true)}><Plus size={16} /> Assisted booking</Button>} />
        <TableShell>
          <thead><tr><Th>Date / time</Th><Th>Patient</Th><Th>Identity</Th><Th>Specialty</Th><Th>Clinician</Th><Th>Status</Th><Th /></tr></thead>
          <tbody>
            {[...state.appointments].sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`)).map((a) => {
              const p = state.patients.find((x) => x.id === a.patientId);
              return (
                <Tr key={a.id}>
                  <Td><span className="font-semibold">{formatDate(a.date)}</span><span className="block text-[11px] text-muted">{a.time}</span></Td>
                  <Td className="text-sm">{patientName(a.patientId)}</Td>
                  <Td><StatusChip status={p?.ninStatus} /></Td>
                  <Td className="text-sm">{a.specialty}</Td>
                  <Td className="text-sm text-muted">{clinicianName(a.clinicianId)}</Td>
                  <Td><StatusChip status={a.status} /></Td>
                  <Td>{a.status === 'Booked' && <Button size="sm" onClick={() => dispatch({ type: 'CHECK_IN', payload: { id: a.id } })}>Check in</Button>}</Td>
                </Tr>
              );
            })}
          </tbody>
        </TableShell>
        <Modal open={showBook} onClose={() => setShowBook(false)} title="Assisted appointment booking">
          <BookingForm onDone={() => setShowBook(false)} />
        </Modal>
      </div>
    );
  }

  // queue
  return (
    <div className="space-y-5">
      <SectionHeader title="Live waiting queue" subtitle="Tokens shown in the waiting area without unnecessary personal data." />
      <div className="grid gap-3 sm:grid-cols-3">
        {state.specialties.map((s) => {
          const tickets = state.queueTickets.filter((t) => t.department === s && t.status === 'Waiting');
          return (
            <Card key={s} className="p-4">
              <p className="text-sm font-bold">{s}</p>
              <p className="mt-1 text-2xl font-extrabold text-brand">{tickets.length} waiting</p>
              <p className="mt-1 text-[11px] text-muted">Next: {tickets[0]?.token || '—'}</p>
            </Card>
          );
        })}
      </div>
      <Card className="p-5">
        <SectionHeader title="Queue tickets" action={<Button size="sm" variant="soft" onClick={() => onNavigate?.('appointments')}><ClipboardList size={15} /> Check in patients</Button>} />
        {state.queueTickets.length === 0 ? <EmptyState icon={ListOrdered} title="Queue is empty" /> : (
          <TableShell className="border-0 shadow-none">
            <thead><tr><Th>Token</Th><Th>Department</Th><Th>Patient</Th><Th>Issued</Th><Th>Status</Th></tr></thead>
            <tbody>
              {state.queueTickets.map((t) => (
                <Tr key={t.id}>
                  <Td><span className="text-lg font-extrabold text-brand-deep">{t.token}</span></Td>
                  <Td className="text-sm">{t.department}</Td>
                  <Td className="text-sm">{patientName(t.patientId)}</Td>
                  <Td className="text-xs text-muted">{formatTime(t.createdAt)}</Td>
                  <Td><StatusChip status={t.status} /></Td>
                </Tr>
              ))}
            </tbody>
          </TableShell>
        )}
      </Card>
    </div>
  );
}

function RegisterModal({ open, onClose, form, setForm, consent, setConsent, register, emergency }) {
  return (
    <Modal open={open} onClose={onClose} title={emergency ? 'Emergency temporary registration' : 'Register new patient'} subtitle={emergency ? 'Treatment first — identity can be linked later.' : 'Identity, demographics and consent are captured together.'} width="max-w-3xl">
      {emergency && <div className="mb-4"><Callout tone="emergency" icon={AlertTriangle} title="Emergency pathway active">A temporary facility ID will be generated. Emergency care must never be delayed by missing identification.</Callout></div>}
      <form onSubmit={register} className="grid gap-4 sm:grid-cols-2">
        <Field label="Full legal name" required><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Nakato Maria" required /></Field>
        <Field label="Date of birth" required><Input type="date" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} required /></Field>
        <Field label="Sex" required><Select value={form.sex} onChange={(e) => setForm({ ...form, sex: e.target.value })}><option>Female</option><option>Male</option><option>Other</option></Select></Field>
        <Field label="Phone number"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+256 7xx xxx xxx" /></Field>
        <Field label="Physical address"><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>
        <Field label="Allergies"><Input value={form.allergies} onChange={(e) => setForm({ ...form, allergies: e.target.value })} /></Field>
        <Field label="Next of kin" className="sm:col-span-2"><Input value={form.nextOfKin} onChange={(e) => setForm({ ...form, nextOfKin: e.target.value })} placeholder="Name and phone" /></Field>

        <Field label="Identity status" required className="sm:col-span-2">
          <Select value={form.ninStatus} onChange={(e) => setForm({ ...form, ninStatus: e.target.value, nin: '' })}>
            <option value="Unverified">Unverified typed NIN</option>
            <option value="Temporary-ID">Temporary facility ID</option>
            <option value="NIRA-Verified" disabled>NIRA-Verified (available after formal integration)</option>
          </Select>
        </Field>
        {form.ninStatus === 'Unverified' && (
          <Field label="National Identification Number" hint="Recorded as Unverified — never presented as officially verified." className="sm:col-span-2">
            <Input value={form.nin} onChange={(e) => setForm({ ...form, nin: e.target.value })} placeholder="NIN" />
          </Field>
        )}

        <div className="sm:col-span-2 rounded-lg border border-line bg-canvas/60 p-4">
          <label className="flex items-center gap-2 text-sm font-semibold text-ink">
            <input type="checkbox" checked={consent.capture} onChange={(e) => setConsent({ ...consent, capture: e.target.checked })} className="accent-brand" />
            Capture data sharing consent now
          </label>
          {consent.capture && (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field label="Sharing scope"><Select value={consent.scope} onChange={(e) => setConsent({ ...consent, scope: e.target.value })}>
                <option value="Internal-Facility-Only">Internal facility only</option>
                <option value="Enrolled-Network">Enrolled network</option>
                <option value="Referral-Specific">Referral specific</option>
              </Select></Field>
              <Field label="Authorised facilities"><Select multiple value={consent.facilities} onChange={(e) => setConsent({ ...consent, facilities: [...e.target.selectedOptions].map((o) => o.value) })} className="min-h-[76px]">
                <option value="fac_nakawa">Nakawa Health Centre IV</option>
                <option value="fac_kisenyi">Kisenyi Health Centre IV</option>
                <option value="fac_mulago">Mulago National Referral Hospital</option>
              </Select></Field>
            </div>
          )}
          {!consent.capture && <p className="mt-2 text-[11px] text-amber-700">Consent can be captured later without delaying emergency treatment.</p>}
        </div>

        <div className="sm:col-span-2 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit"><CheckCircle2 size={16} /> {emergency ? 'Register emergency patient' : 'Register patient'}</Button>
        </div>
      </form>
    </Modal>
  );
}
