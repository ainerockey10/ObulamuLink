import React, { useState } from 'react';
import {
  AlertTriangle, CheckCircle2, ClipboardList, Package, Pill, ShieldCheck,
  TrendingUp, XCircle,
} from 'lucide-react';
import { useApp } from '../../store/AppStore';
import { daysSince, formatDate, formatTime, formatUGX } from '../../lib/utils';
import { Button, Callout, Card, EmptyState, SectionHeader, StatCard, StatusChip, TableShell, Td, Th, Tr } from '../../components/ui';
import { MedicinePriceTable } from '../shared';

export default function Pharmacy({ view }) {
  const { state, dispatch } = useApp();
  const nameOf = (id) => state.patients.find((p) => p.id === id)?.name || '—';
  const pending = state.prescriptions.filter((p) => p.status === 'Pending');
  const stale = state.medicineListings.filter((m) => daysSince(m.submittedAt) > 7);
  const lowStock = state.medicineListings.filter((m) => m.stock <= 20);

  const setStatus = (id, status) => dispatch({ type: 'DISPENSE', payload: { id, status } });

  if (view === 'overview') {
    return (
      <div className="space-y-6">
        <SectionHeader title="Pharmacy overview" subtitle="Receive, verify and dispense electronic prescriptions — keep stock current." />
        <div className="grid gap-4 sm:grid-cols-4">
          <StatCard label="Pending prescriptions" value={pending.length} icon={ClipboardList} tone="amber" />
          <StatCard label="Dispensed" value={state.prescriptions.filter((p) => p.status === 'Dispensed').length} icon={CheckCircle2} tone="success" />
          <StatCard label="Low stock listings" value={lowStock.length} icon={Package} tone="amber" />
          <StatCard label="Stale (>7 days)" value={stale.length} icon={AlertTriangle} tone="emergency" />
        </div>
        <Callout tone="info" icon={ShieldCheck} title="Verification is a professional responsibility">
          Prescriptions arriving here are legible and structured, but the pharmacist performs the final dispensing check. Safety-rule warnings are advisory only in this phase.
        </Callout>
        <Card className="p-5">
          <SectionHeader title="Pending prescriptions" action={<Button size="sm" variant="soft" onClick={() => dispatch({ type: 'ADD_TOAST', payload: { message: 'Open the Dispensing module to process prescriptions.', tone: 'info' } })}>Go to dispensing</Button>} />
          {pending.length === 0 ? <EmptyState icon={Pill} title="Nothing pending" /> : (
            <TableShell className="border-0 shadow-none">
              <thead><tr><Th>Patient</Th><Th>Medicines</Th><Th>Prescriber</Th><Th>Target</Th><Th>Status</Th></tr></thead>
              <tbody>
                {pending.map((p) => (
                  <Tr key={p.id}>
                    <Td className="font-semibold">{nameOf(p.patientId)}</Td>
                    <Td className="text-sm">{p.items.map((i) => `${i.generic} ${i.strength}`).join(', ')}</Td>
                    <Td className="text-sm text-muted">{state.users.find((u) => u.id === p.prescriberId)?.name}</Td>
                    <Td className="text-sm text-muted">{p.targetPharmacy}</Td>
                    <Td><StatusChip status={p.status} /></Td>
                  </Tr>
                ))}
              </tbody>
            </TableShell>
          )}
        </Card>
      </div>
    );
  }

  if (view === 'prescriptions') {
    return (
      <div className="space-y-5">
        <SectionHeader title="Prescriptions" subtitle="All electronic prescriptions and their dispensing status." />
        {state.prescriptions.length === 0 ? <Card><EmptyState icon={ClipboardList} title="No prescriptions" /></Card> : (
          <div className="grid gap-4 lg:grid-cols-2">
            {state.prescriptions.map((p) => {
              const patient = state.patients.find((x) => x.id === p.patientId);
              return (
                <Card key={p.id} className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div><p className="font-bold">{nameOf(p.patientId)}</p><p className="text-[11px] text-muted">{formatDate(p.createdAt)} · {state.users.find((u) => u.id === p.prescriberId)?.name}</p></div>
                    <StatusChip status={p.status} />
                  </div>
                  <div className="mt-3 space-y-2">
                    {p.items.map((item, i) => (
                      <div key={i} className="rounded-lg border border-line bg-canvas/50 px-3 py-2 text-sm">
                        <span className="font-semibold">{item.generic}</span> {item.strength} · {item.form} · {item.dose} · {item.frequency} · {item.duration}
                      </div>
                    ))}
                  </div>
                  {patient?.allergies && patient.allergies !== 'None known' && (
                    <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-amber-700"><AlertTriangle size={13} /> Allergy on file: {patient.allergies}</p>
                  )}
                  {p.dispensedAt && <p className="mt-3 flex items-center gap-1.5 text-[11px] text-care-green"><CheckCircle2 size={13} /> Dispensed {formatDate(p.dispensedAt)} at {formatTime(p.dispensedAt)}</p>}
                </Card>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (view === 'dispensing') {
    return (
      <div className="space-y-5">
        <SectionHeader title="Dispensing" subtitle="Confirm checks, record dispensed batches and update inventory." />
        {pending.length === 0 ? <Card><EmptyState icon={Pill} title="Queue is clear" description="New prescriptions from doctors will appear here." /></Card> : (
          <div className="space-y-4">
            {pending.map((p) => {
              const patient = state.patients.find((x) => x.id === p.patientId);
              return (
                <Card key={p.id} className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-lg font-bold">{nameOf(p.patientId)}</p>
                      <p className="text-[11px] text-muted">Prescription {p.id} · {state.users.find((u) => u.id === p.prescriberId)?.name}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <StatusChip status={patient?.ninStatus} />
                      {patient?.allergies && patient.allergies !== 'None known' && <StatusChip status="Emergency" label={`Allergy: ${patient.allergies}`} />}
                    </div>
                  </div>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {p.items.map((item, i) => (
                      <div key={i} className="rounded-lg border border-line bg-canvas/50 px-3 py-2 text-sm">
                        <strong>{item.generic}</strong> — {item.strength}, {item.form}<br />
                        <span className="text-xs text-muted">{item.dose} · {item.frequency} · {item.duration}</span>
                      </div>
                    ))}
                  </div>
                  {p.safetyNotes?.length > 0 && <p className="mt-3 flex items-center gap-1.5 text-xs text-muted"><ShieldCheck size={13} className="text-care-green" /> Safety review: {p.safetyNotes.join(' ')}</p>}
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                    <Button onClick={() => setStatus(p.id, 'Dispensed')}><CheckCircle2 size={15} /> Dispense</Button>
                    <Button variant="soft" onClick={() => setStatus(p.id, 'Partially Dispensed')}>Partial dispense</Button>
                    <Button variant="ghost" onClick={() => setStatus(p.id, 'Unavailable')}><XCircle size={15} /> Unavailable</Button>
                    <Button variant="ghost" className="!text-emergency" onClick={() => setStatus(p.id, 'Cancelled')}>Cancel</Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <SectionHeader title="Stock & prices" subtitle="Keep community-facing listings current — stale data is hidden after seven days." />
      <Callout tone="warning" icon={TrendingUp} title="Same meaning everywhere">
        Every listing shows its NDA validation, formulation, stock, price and last verification time. A listing does not imply a medicine is suitable for a particular patient.
      </Callout>
      <MedicinePriceTable editable />
    </div>
  );
}
