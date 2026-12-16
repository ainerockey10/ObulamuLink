import React, { useState } from 'react';
import {
  AlertTriangle, CheckCircle2, ClipboardList, FileSignature, FlaskConical,
  History, ListOrdered, PenLine, Pill, ShieldCheck, Stethoscope,
} from 'lucide-react';
import { useApp } from '../../store/AppStore';
import { formatDate, formatTime, uid } from '../../lib/utils';
import { Button, Callout, Card, EmptyState, Field, Input, Modal, SectionHeader, Select, StatCard, StatusChip, TableShell, Td, Textarea, Th, Tr, UrgencyChip } from '../../components/ui';

const blankItem = () => ({ generic: '', brand: '', strength: '', form: 'Tablet', dose: '', frequency: '', duration: '' });

export default function Doctor({ view }) {
  const { state, dispatch } = useApp();
  const me = state.currentUser;
  const [encounterId, setEncounterId] = useState(null);
  const [soap, setSoap] = useState({ subjective: '', objective: '', assessment: '', plan: '' });
  const [diagnosis, setDiagnosis] = useState('');
  const [labModal, setLabModal] = useState(false);
  const [labTest, setLabTest] = useState('Malaria RDT');
  const [rxModal, setRxModal] = useState(false);
  const [rxItems, setRxItems] = useState([blankItem()]);
  const [safetyNotes, setSafetyNotes] = useState('Allergy and interaction check reviewed by prescriber.');
  const [targetPharmacy, setTargetPharmacy] = useState('On-site dispensary');

  const myEncounters = state.encounters.filter((e) => e.clinicianId === me || !e.clinicianId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const drafts = myEncounters.filter((e) => e.status === 'Draft');
  const active = myEncounters.find((e) => e.id === encounterId) || drafts[0];
  const history = active ? state.encounters.filter((e) => e.patientId === active.patientId && e.id !== active.id) : [];
  const patient = state.patients.find((p) => p.id === active?.patientId);
  const myLabs = state.labOrders;
  const myRx = state.prescriptions;
  const nameOf = (id) => state.patients.find((p) => p.id === id)?.name || '—';

  const loadEncounter = (e) => {
    setEncounterId(e.id);
    setSoap({ ...e.soap });
    setDiagnosis((e.diagnosis || []).join(', '));
  };

  const saveDraft = () => {
    if (!active) return;
    dispatch({ type: 'SAVE_NOTE', payload: { id: active.id, soap, diagnosis: diagnosis.split(',').map((d) => d.trim()).filter(Boolean) } });
  };
  const sign = () => {
    if (!active) return;
    saveDraft();
    dispatch({ type: 'SIGN_NOTE', payload: { id: active.id } });
    dispatch({ type: 'COMPLETE_QUEUE', payload: {
      id: state.queueTickets.find((t) => t.appointmentId === active.appointmentId)?.id,
      appointmentId: active.appointmentId,
    } });
  };

  const orderLab = () => {
    dispatch({ type: 'CREATE_LAB_ORDER', payload: { order: {
      id: uid('lab'), encounterId: active.id, patientId: active.patientId, testCode: labTest,
      status: 'Ordered', requestedBy: me, result: null, referenceRange: 'See lab manual',
      verifiedBy: null, verifiedAt: null, createdAt: new Date().toISOString(),
    } } });
    setLabModal(false);
  };

  const createRx = () => {
    dispatch({ type: 'CREATE_PRESCRIPTION', payload: { prescription: {
      id: uid('rx'), encounterId: active.id, patientId: active.patientId, prescriberId: me,
      items: rxItems.filter((i) => i.generic && i.strength), safetyNotes: [safetyNotes],
      targetPharmacy, status: 'Pending', dispensedAt: null, dispensedBy: null, createdAt: new Date().toISOString(),
    } } });
    setRxModal(false);
    setRxItems([blankItem()]);
  };

  if (view === 'overview') {
    return (
      <div className="space-y-6">
        <SectionHeader title="Doctor overview" subtitle="Your clinic day at a glance." />
        <div className="grid gap-4 sm:grid-cols-4">
          <StatCard label="Draft notes to finish" value={drafts.length} icon={PenLine} tone="amber" />
          <StatCard label="Signed encounters" value={myEncounters.filter((e) => e.status === 'Signed').length} icon={FileSignature} tone="success" />
          <StatCard label="Pending lab orders" value={myLabs.filter((l) => l.status === 'Ordered').length} icon={FlaskConical} />
          <StatCard label="Prescriptions sent" value={myRx.length} icon={Pill} tone="neutral" />
        </div>
        <Callout tone="info" icon={ShieldCheck} title="You remain the clinical authority">
          Voice Scribe and AI suggestions are Phase 2 and produce draft content only. Every note is reviewed and explicitly signed by you.
        </Callout>
        <Card className="p-5">
          <SectionHeader title="Encounters assigned to you" action={<Button size="sm" variant="soft" onClick={() => drafts[0] && loadEncounter(drafts[0])}>Open first draft</Button>} />
          {myEncounters.length === 0 ? <EmptyState icon={Stethoscope} title="No encounters yet" /> : (
            <TableShell className="border-0 shadow-none">
              <thead><tr><Th>Patient</Th><Th>Date</Th><Th>Urgency</Th><Th>Assessment</Th><Th>Status</Th><Th /></tr></thead>
              <tbody>
                {myEncounters.map((e) => (
                  <Tr key={e.id}>
                    <Td className="font-semibold">{nameOf(e.patientId)}</Td>
                    <Td className="text-sm text-muted">{formatDate(e.createdAt)}</Td>
                    <Td><UrgencyChip urgency={e.urgency} /></Td>
                    <Td className="text-sm text-muted">{e.soap.assessment || '—'}</Td>
                    <Td><StatusChip status={e.status} /></Td>
                    <Td><Button size="sm" variant="soft" onClick={() => loadEncounter(e)}>Open</Button></Td>
                  </Tr>
                ))}
              </tbody>
            </TableShell>
          )}
        </Card>
      </div>
    );
  }

  if (view === 'queue') {
    const queue = state.queueTickets.filter((t) => ['Called', 'Waiting'].includes(t.status));
    return (
      <div className="space-y-5">
        <SectionHeader title="My consultation queue" subtitle="Called patients appear first. Waiting-area displays show tokens only." />
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {queue.length === 0 && <Card className="col-span-full"><EmptyState icon={ListOrdered} title="Queue is empty" /></Card>}
          {queue.map((t) => {
            const e = state.encounters.find((x) => x.appointmentId === t.appointmentId);
            return (
              <Card key={t.id} className="p-4">
                <div className="flex items-start justify-between"><p className="text-xl font-extrabold text-brand-deep">{t.token}</p><StatusChip status={t.status} /></div>
                <p className="mt-1 font-bold">{nameOf(t.patientId)}</p>
                <p className="text-[11px] text-muted">{t.department}</p>
                <div className="mt-3 flex gap-2">
                  <Button size="sm" onClick={() => { const enc = e || myEncounters[0]; if (enc) loadEncounter(enc); }}>Open consultation</Button>
                  <Button size="sm" variant="ghost" className="!text-care-green" onClick={() => dispatch({ type: 'COMPLETE_QUEUE', payload: { id: t.id, appointmentId: t.appointmentId } })}>Complete</Button>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    );
  }

  if (view === 'consultations') {
    if (!active) return <Card><EmptyState icon={Stethoscope} title="No encounter selected" description="Open a draft from the overview to begin a consultation." /></Card>;
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1>Consultation · {patient?.name}</h1>
            <p className="mt-1 text-sm text-muted">Identity: <StatusChip status={patient?.ninStatus} /> · Allergies: <strong className="text-amber-700">{patient?.allergies}</strong></p>
          </div>
          <Select value={active.id} onChange={(e) => loadEncounter(myEncounters.find((x) => x.id === e.target.value))} className="w-auto min-w-[240px]">
            {myEncounters.map((e) => <option key={e.id} value={e.id}>{nameOf(e.patientId)} · {formatDate(e.createdAt)}</option>)}
          </Select>
        </div>

        <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
          <Card className="p-5">
            <div className="mb-4 flex items-center gap-2"><PenLine size={17} className="text-brand" /><h3>SOAP clinical note</h3><StatusChip status={active.status} className="ml-auto" /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                ['subjective', 'Subjective', 'Patient-reported symptoms and history'],
                ['objective', 'Objective', 'Examination findings and vitals'],
                ['assessment', 'Assessment', 'Clinical impression / differential'],
                ['plan', 'Plan', 'Investigations, treatment and follow-up'],
              ].map(([key, label, placeholder]) => (
                <Field key={key} label={label}><Textarea value={soap[key]} onChange={(e) => setSoap({ ...soap, [key]: e.target.value })} placeholder={placeholder} className="min-h-[120px]" /></Field>
              ))}
            </div>
            <Field label="Diagnosis" className="mt-4" hint="Separate multiple diagnoses with a comma."><Input value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} placeholder="e.g. Malaria, Typhoid (suspected)" /></Field>
            <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
              <Button variant="ghost" onClick={saveDraft}>Save draft</Button>
              <Button variant="soft" onClick={() => setLabModal(true)}><FlaskConical size={15} /> Order lab test</Button>
              <Button variant="soft" onClick={() => setRxModal(true)}><Pill size={15} /> Create prescription</Button>
              <Button className="ml-auto" onClick={sign} disabled={active.status === 'Signed'}><FileSignature size={16} /> Sign note</Button>
            </div>
            {active.signedAt && <p className="mt-3 flex items-center gap-1.5 text-xs text-care-green"><CheckCircle2 size={14} /> Signed {formatDate(active.signedAt)} at {formatTime(active.signedAt)} — record is now final and traceable.</p>}
          </Card>

          <div className="space-y-4">
            <Card className="p-4">
              <div className="flex items-center gap-2"><History size={17} className="text-brand" /><h3>Patient history</h3></div>
              <p className="mt-1 text-[11px] text-muted">Chronological, with source and date.</p>
              <div className="thin-scroll mt-3 max-h-80 space-y-2 overflow-y-auto">
                {history.length === 0 && <p className="text-xs text-muted">No previous encounters.</p>}
                {history.map((e) => (
                  <div key={e.id} className="rounded-lg border border-line bg-canvas/60 p-3">
                    <p className="text-xs font-bold">{formatDate(e.createdAt)}</p>
                    <p className="mt-1 text-[11px] text-muted">{e.soap.assessment || e.diagnosis?.join(', ') || 'Encounter'}</p>
                    <div className="mt-1"><StatusChip status={e.status} /></div>
                  </div>
                ))}
              </div>
            </Card>
            <Card className="p-4">
              <h3>Triage summary</h3>
              <div className="mt-2"><UrgencyChip urgency={active.urgency} /></div>
              <p className="mt-2 text-xs text-muted">{active.urgencyReason}</p>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                {[['Temp', `${active.vitals.temperature}°C`], ['BP', `${active.vitals.bpSystolic}/${active.vitals.bpDiastolic}`], ['Pulse', `${active.vitals.pulse}`], ['SpO₂', `${active.vitals.spo2}%`]].map(([k, v]) => (
                  <div key={k} className="rounded bg-canvas px-2 py-1.5"><span className="text-muted">{k}: </span><strong>{v}</strong></div>
                ))}
              </div>
            </Card>
            <Callout tone="warning" icon={AlertTriangle} title="Human review required">
              Safety checks are advisory. You must review any alert before prescribing — automated checks never replace clinical judgement.
            </Callout>
          </div>
        </div>

        <Modal open={labModal} onClose={() => setLabModal(false)} title="Order a lab test">
          <form onSubmit={(e) => { e.preventDefault(); orderLab(); }} className="grid gap-4">
            <Field label="Test" required><Select value={labTest} onChange={(e) => setLabTest(e.target.value)}>
              {['Malaria RDT', 'Complete Blood Count', 'Urinalysis', 'HIV Rapid Test', 'Blood Glucose', 'Sputum AFB'].map((t) => <option key={t}>{t}</option>)}
            </Select></Field>
            <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setLabModal(false)}>Cancel</Button><Button type="submit">Place order</Button></div>
          </form>
        </Modal>

        <Modal open={rxModal} onClose={() => setRxModal(false)} title="Create electronic prescription" subtitle="Structured medicines with NDA generic codes where available." width="max-w-3xl">
          <form onSubmit={(e) => { e.preventDefault(); createRx(); }} className="grid gap-4">
            {rxItems.map((item, i) => (
              <div key={i} className="grid gap-3 rounded-lg border border-line bg-canvas/50 p-3 sm:grid-cols-3">
                <Field label="Generic (NDA code)"><Input value={item.generic} onChange={(e) => { const a = [...rxItems]; a[i] = { ...item, generic: e.target.value }; setRxItems(a); }} placeholder="Paracetamol" /></Field>
                <Field label="Brand"><Input value={item.brand} onChange={(e) => { const a = [...rxItems]; a[i] = { ...item, brand: e.target.value }; setRxItems(a); }} /></Field>
                <Field label="Strength"><Input value={item.strength} onChange={(e) => { const a = [...rxItems]; a[i] = { ...item, strength: e.target.value }; setRxItems(a); }} placeholder="500mg" /></Field>
                <Field label="Form"><Select value={item.form} onChange={(e) => { const a = [...rxItems]; a[i] = { ...item, form: e.target.value }; setRxItems(a); }}>{['Tablet', 'Capsule', 'Suspension', 'Injection', 'Cream'].map((f) => <option key={f}>{f}</option>)}</Select></Field>
                <Field label="Dose"><Input value={item.dose} onChange={(e) => { const a = [...rxItems]; a[i] = { ...item, dose: e.target.value }; setRxItems(a); }} placeholder="1 tablet" /></Field>
                <Field label="Frequency"><Input value={item.frequency} onChange={(e) => { const a = [...rxItems]; a[i] = { ...item, frequency: e.target.value }; setRxItems(a); }} placeholder="Every 6 hours" /></Field>
                <Field label="Duration" className="sm:col-span-2"><Input value={item.duration} onChange={(e) => { const a = [...rxItems]; a[i] = { ...item, duration: e.target.value }; setRxItems(a); }} placeholder="5 days" /></Field>
                <div className="flex items-end"><Button type="button" variant="ghost" className="!text-emergency" onClick={() => setRxItems(rxItems.filter((_, j) => j !== i))}>Remove</Button></div>
              </div>
            ))}
            <Button type="button" variant="soft" onClick={() => setRxItems([...rxItems, blankItem()])}>+ Add medicine</Button>
            <Field label="Safety review note"><Textarea value={safetyNotes} onChange={(e) => setSafetyNotes(e.target.value)} /></Field>
            <Field label="Target pharmacy"><Select value={targetPharmacy} onChange={(e) => setTargetPharmacy(e.target.value)}><option>On-site dispensary</option><option>Nakawa Community Pharmacy</option><option>Kisenyi Chemists Ltd</option></Select></Field>
            <Callout tone="warning" icon={AlertTriangle} title="Prescriber confirmation">I confirm I have reviewed allergies, interactions and dosing. This prescription will be sent to the pharmacy module for verification.</Callout>
            <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setRxModal(false)}>Cancel</Button><Button type="submit"><Pill size={15} /> Send to pharmacy</Button></div>
          </form>
        </Modal>
      </div>
    );
  }

  if (view === 'lab') {
    return (
      <div className="space-y-5">
        <SectionHeader title="Lab orders & results" subtitle="Record and verify results against reference ranges." />
        <TableShell>
          <thead><tr><Th>Test</Th><Th>Patient</Th><Th>Ordered</Th><Th>Result</Th><Th>Reference</Th><Th>Status</Th><Th /></tr></thead>
          <tbody>
            {myLabs.map((o) => (
              <Tr key={o.id}>
                <Td className="font-semibold">{o.testCode}</Td>
                <Td className="text-sm">{nameOf(o.patientId)}</Td>
                <Td className="text-xs text-muted">{formatDate(o.createdAt)}</Td>
                <Td className="text-sm">{o.result || <span className="text-muted">Awaiting result</span>}</Td>
                <Td className="text-xs text-muted">{o.referenceRange}</Td>
                <Td><StatusChip status={o.status === 'Result Available' ? 'Completed' : 'Pending'} label={o.status} /></Td>
                <Td>{!o.result && <ResultButton order={o} dispatch={dispatch} />}</Td>
              </Tr>
            ))}
          </tbody>
        </TableShell>
      </div>
    );
  }

  // prescriptions
  return (
    <div className="space-y-5">
      <SectionHeader title="Prescriptions" subtitle="Structured prescriptions sent to the pharmacy module." />
      {myRx.length === 0 ? <Card><EmptyState icon={Pill} title="No prescriptions yet" /></Card> : (
        <TableShell>
          <thead><tr><Th>Patient</Th><Th>Medicines</Th><Th>Pharmacy</Th><Th>Sent</Th><Th>Status</Th></tr></thead>
          <tbody>
            {myRx.map((p) => (
              <Tr key={p.id}>
                <Td className="font-semibold">{nameOf(p.patientId)}</Td>
                <Td className="text-sm">{p.items.map((i) => `${i.generic} ${i.strength}`).join(', ')}</Td>
                <Td className="text-sm text-muted">{p.targetPharmacy}</Td>
                <Td className="text-xs text-muted">{formatDate(p.createdAt)}</Td>
                <Td><StatusChip status={p.status} /></Td>
              </Tr>
            ))}
          </tbody>
        </TableShell>
      )}
    </div>
  );
}

function ResultButton({ order, dispatch }) {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState('');
  return (
    <>
      <Button size="sm" variant="soft" onClick={() => setOpen(true)}>Record result</Button>
      <Modal open={open} onClose={() => setOpen(false)} title={`Record result · ${order.testCode}`}>
        <form onSubmit={(e) => { e.preventDefault(); dispatch({ type: 'UPDATE_LAB_RESULT', payload: { id: order.id, result } }); setOpen(false); }} className="grid gap-4">
          <Field label="Result" required><Textarea value={result} onChange={(e) => setResult(e.target.value)} placeholder="Enter structured result…" required /></Field>
          <p className="text-[11px] text-muted">Reference range: {order.referenceRange}</p>
          <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit">Verify & record</Button></div>
        </form>
      </Modal>
    </>
  );
}
