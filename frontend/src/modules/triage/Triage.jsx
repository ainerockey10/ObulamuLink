import React, { useMemo, useState } from 'react';
import {
  Activity, AlertTriangle, CheckCircle2, ClipboardList, HeartPulse, ListOrdered,
  LockKeyhole, Stethoscope, Thermometer, Wind,
} from 'lucide-react';
import { useApp } from '../../store/AppStore';
import { formatTime, uid } from '../../lib/utils';
import { Button, Callout, Card, EmptyState, Field, Input, SectionHeader, Select, StatCard, StatusChip, TableShell, Td, Textarea, Th, Tr, UrgencyChip } from '../../components/ui';

const ruleFlag = (v) => {
  if (!v) return { urgency: 'Routine', reason: 'No vitals captured yet' };
  if (Number(v.spo2) < 92 || Number(v.bpSystolic) < 90 || Number(v.temperature) >= 39.5) {
    return { urgency: 'Emergency', reason: 'Critical vital-sign threshold detected' };
  }
  if (Number(v.temperature) >= 38 || Number(v.pulse) > 110) {
    return { urgency: 'Priority', reason: 'Abnormal temperature or pulse' };
  }
  return { urgency: 'Routine', reason: 'Vitals within expected range' };
};

export default function Triage({ view }) {
  const { state, dispatch } = useApp();
  const [selectedId, setSelectedId] = useState(null);
  const [vitals, setVitals] = useState({ temperature: '', bpSystolic: '', bpDiastolic: '', pulse: '', spo2: '', weight: '' });
  const [symptoms, setSymptoms] = useState('');
  const [urgency, setUrgency] = useState('Routine');
  const [reason, setReason] = useState('');

  const candidates = state.appointments.filter((a) => ['Checked-In', 'Waiting'].includes(a.status));
  const triagedToday = state.encounters.filter((e) => e.triageAt);
  const emergencies = triagedToday.filter((e) => e.urgency === 'Emergency');
  const flag = ruleFlag(vitals);
  const overridden = urgency !== flag.urgency;
  const patient = state.patients.find((p) => p.id === selectedId);
  const selectedAppt = candidates.find((a) => a.patientId === selectedId);

  const selectPatient = (id) => {
    setSelectedId(id);
    const existing = state.encounters.find((e) => e.patientId === id && e.status === 'Draft');
    if (existing) {
      setVitals(Object.fromEntries(Object.entries(existing.vitals).map(([k, v]) => [k, String(v)])));
      setSymptoms(existing.symptoms);
      setUrgency(existing.urgency);
      setReason(existing.urgencyReason || '');
    } else {
      setVitals({ temperature: '', bpSystolic: '', bpDiastolic: '', pulse: '', spo2: '', weight: '' });
      setSymptoms(''); setUrgency('Routine'); setReason('');
    }
  };

  const save = (e) => {
    e.preventDefault();
    if (!selectedAppt) return;
    if (overridden && !reason.trim()) {
      dispatch({ type: 'ADD_TOAST', payload: { message: 'Override requires a documented reason.', tone: 'error' } });
      return;
    }
    dispatch({ type: 'RECORD_TRIAGE', payload: {
      appointmentId: selectedAppt.id, patientId: selectedId,
      vitals: {
        temperature: Number(vitals.temperature) || 0, bpSystolic: Number(vitals.bpSystolic) || 0,
        bpDiastolic: Number(vitals.bpDiastolic) || 0, pulse: Number(vitals.pulse) || 0,
        spo2: Number(vitals.spo2) || 0, weight: Number(vitals.weight) || 0,
      },
      symptoms, urgency, urgencyReason: overridden ? reason : flag.reason, overridden,
    } });
  };

  const nameOf = (id) => state.patients.find((p) => p.id === id)?.name || 'Unknown';
  const ticketOf = (apptId) => state.queueTickets.find((t) => t.appointmentId === apptId)?.token || '—';

  if (view === 'overview') {
    return (
      <div className="space-y-6">
        <SectionHeader title="Triage overview" subtitle="Identify urgent cases quickly and record vital signs accurately." />
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Awaiting triage" value={candidates.filter((a) => a.status === 'Checked-In').length} icon={ListOrdered} tone="amber" />
          <StatCard label="Triaged today" value={triagedToday.length} icon={ClipboardList} tone="brand" />
          <StatCard label="Emergency flags" value={emergencies.length} icon={AlertTriangle} tone="emergency" />
        </div>
        <Callout tone="emergency" icon={AlertTriangle} title="Never silently downgrade a possible emergency">
          Urgency is always shown as a text label with an icon — never by colour alone. Any override of a critical flag requires a recorded reason.
        </Callout>
        <Callout tone="info" icon={LockKeyhole} title="AI Triage Assistant is Phase 2 — not active in this MVP">
          This workspace uses deterministic, rule-based flags only. When AI assistance is introduced it will run separately, require nurse confirmation, and never block this workflow.
        </Callout>
        <Card className="p-5">
          <SectionHeader title="Patients ready for triage" action={<Button size="sm" variant="soft" onClick={() => candidates[0] && (selectPatient(candidates[0].patientId), dispatch({ type: 'ADD_TOAST', payload: { message: 'Open the Triage module to record vitals.', tone: 'info' } }))}>Open triage</Button>} />
          {candidates.length === 0 ? <EmptyState icon={HeartPulse} title="No patients waiting" /> : (
            <TableShell className="border-0 shadow-none">
              <thead><tr><Th>Token</Th><Th>Patient</Th><Th>Complaint</Th><Th>Checked in</Th><Th /></tr></thead>
              <tbody>
                {candidates.map((a) => (
                  <Tr key={a.id}>
                    <Td className="font-extrabold text-brand-deep">{ticketOf(a.id)}</Td>
                    <Td className="font-semibold">{nameOf(a.patientId)}</Td>
                    <Td className="text-sm text-muted">{state.encounters.find((e) => e.appointmentId === a.id)?.symptoms || 'Not yet recorded'}</Td>
                    <Td className="text-xs text-muted">{formatTime(a.checkInAt)}</Td>
                    <Td><Button size="sm" variant="soft" onClick={() => selectPatient(a.patientId)}>Start triage</Button></Td>
                  </Tr>
                ))}
              </tbody>
            </TableShell>
          )}
        </Card>
      </div>
    );
  }

  if (view === 'queue' || !selectedId) {
    return (
      <div className="space-y-5">
        <SectionHeader title="Triage queue" subtitle="Select a patient to record symptoms and vital signs." />
        {candidates.length === 0 ? <Card><EmptyState icon={ListOrdered} title="No patients in queue" /></Card> : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {candidates.map((a) => {
              const p = state.patients.find((x) => x.id === a.patientId);
              const encounter = state.encounters.find((e) => e.appointmentId === a.id);
              return (
                <Card key={a.id} className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-lg font-extrabold text-brand-deep">{ticketOf(a.id)}</p>
                      <p className="text-sm font-bold">{p?.name}</p>
                      <p className="text-[11px] text-muted">{a.specialty} · {a.time}</p>
                    </div>
                    <StatusChip status={p?.ninStatus} />
                  </div>
                  <p className="mt-3 line-clamp-2 text-xs text-muted">{encounter?.symptoms || 'Presenting complaint not yet recorded.'}</p>
                  <Button className="mt-3 w-full" size="sm" onClick={() => selectPatient(a.patientId)}><Stethoscope size={14} /> Record triage</Button>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
      <div className="space-y-5">
        <SectionHeader title={`Triage · ${patient?.name || 'Patient'}`} subtitle={`Token ${ticketOf(selectedAppt?.id)} · ${selectedAppt?.specialty || ''}`} />
        <Card className="p-5">
          <div className="mb-4 flex flex-wrap gap-2">
            <StatusChip status={patient?.ninStatus} />
            {patient?.allergies && <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800"><AlertTriangle size={12} /> Allergies: {patient.allergies}</span>}
          </div>
          <form onSubmit={save} className="space-y-5">
            <div>
              <h3 className="mb-3">Presenting complaint & symptoms</h3>
              <Field label="Symptoms" required><Textarea value={symptoms} onChange={(e) => setSymptoms(e.target.value)} placeholder="Describe the presenting complaint in the patient's own words…" required /></Field>
            </div>

            <div>
              <h3 className="mb-3 flex items-center gap-2"><Activity size={16} className="text-brand" /> Vital signs</h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Field label="Temperature (°C)" required><Input type="number" step="0.1" value={vitals.temperature} onChange={(e) => setVitals({ ...vitals, temperature: e.target.value })} placeholder="36.8" required /></Field>
                <Field label="Blood pressure · systolic"><Input type="number" value={vitals.bpSystolic} onChange={(e) => setVitals({ ...vitals, bpSystolic: e.target.value })} placeholder="120" /></Field>
                <Field label="Blood pressure · diastolic"><Input type="number" value={vitals.bpDiastolic} onChange={(e) => setVitals({ ...vitals, bpDiastolic: e.target.value })} placeholder="80" /></Field>
                <Field label="Pulse (bpm)"><Input type="number" value={vitals.pulse} onChange={(e) => setVitals({ ...vitals, pulse: e.target.value })} placeholder="76" /></Field>
                <Field label="SpO₂ (%)"><Input type="number" value={vitals.spo2} onChange={(e) => setVitals({ ...vitals, spo2: e.target.value })} placeholder="98" /></Field>
                <Field label="Weight (kg)"><Input type="number" step="0.1" value={vitals.weight} onChange={(e) => setVitals({ ...vitals, weight: e.target.value })} placeholder="60" /></Field>
              </div>
              <p className="mt-2 text-[11px] text-muted">A thermal screen is a preliminary aid only — any abnormal or doubtful temperature must be confirmed with a clinical thermometer.</p>
            </div>

            <div>
              <h3 className="mb-3">Urgency decision</h3>
              <div className="grid gap-2 sm:grid-cols-3">
                {['Emergency', 'Priority', 'Routine'].map((u) => (
                  <button type="button" key={u} onClick={() => setUrgency(u)} className={`rounded-lg border px-3 py-3 text-left transition ${urgency === u ? 'border-brand bg-mint ring-2 ring-brand/15' : 'border-line bg-surface hover:bg-canvas'}`}>
                    <UrgencyChip urgency={u} />
                    <p className="mt-1.5 text-[11px] text-muted">{{ Emergency: 'Immediate care', Priority: 'Seen before routine', Routine: 'Standard queue' }[u]}</p>
                  </button>
                ))}
              </div>
              <Field label="Reason / flags" className="mt-3" hint={overridden ? 'Required because you are overriding the rule-based flag.' : 'Capture the clinical reason for this category.'}>
                <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Respiratory distress, SpO₂ 88%" required={overridden} />
              </Field>
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
              <Button type="button" variant="ghost" onClick={() => setSelectedId(null)}>Back to queue</Button>
              <Button type="submit"><CheckCircle2 size={16} /> Confirm & save triage</Button>
            </div>
          </form>
        </Card>
      </div>

      <div className="space-y-4">
        <Card className="p-4">
          <div className="flex items-center gap-2"><Thermometer size={17} className="text-brand" /><h3>Rule-based flag</h3></div>
          <p className="mt-2 text-[11px] text-muted">Deterministic advisory only — the nurse decision is final.</p>
          <div className="mt-3"><UrgencyChip urgency={flag.urgency} /></div>
          <p className="mt-2 text-sm text-ink/80">{flag.reason}</p>
          {overridden && <div className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900"><strong>Override recorded:</strong> nurse selected {urgency} instead of {flag.urgency}. A reason is required and will be audited.</div>}
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-2"><Wind size={17} className="text-amber-600" /><h3>AI suggestion</h3></div>
          <div className="mt-3 rounded-lg border border-dashed border-line bg-canvas/60 p-4 text-center">
            <LockKeyhole size={18} className="mx-auto text-muted" />
            <p className="mt-2 text-xs font-semibold text-muted">AI Triage Assistant — Phase 2</p>
            <p className="mt-1 text-[11px] leading-snug text-muted">Not active in this MVP. It will appear here as a clearly separated suggestion requiring your confirmation. Core triage never depends on it.</p>
          </div>
        </Card>

        <Callout tone="warning" icon={AlertTriangle} title="Emergency rule">
          Never downgrade a possible emergency. If in doubt, choose Emergency — a nurse or doctor always confirms.
        </Callout>
      </div>
    </div>
  );
}
