import React, { useMemo, useState } from 'react';
import {
  Activity, BarChart3, Download, LockKeyhole, Plus, RefreshCw, ScrollText,
  Settings2, ShieldCheck, Trash2, Users, Wifi, WifiOff,
} from 'lucide-react';
import { useApp } from '../../store/AppStore';
import { classNames, formatDate, formatTime, todayISODate, uid } from '../../lib/utils';
import { Button, Callout, Card, EmptyState, Field, Input, Modal, SectionHeader, Select, StatCard, StatusChip, TableShell, Td, Th, Tr } from '../../components/ui';

export default function Admin({ view }) {
  const { state, dispatch } = useApp();
  const [addUser, setAddUser] = useState(false);
  const [userForm, setUserForm] = useState({ name: '', role: 'Receptionist', specialty: '' });
  const [addRoster, setAddRoster] = useState(false);
  const [rosterForm, setRosterForm] = useState({ staffId: 'u_doctor1', date: todayISODate(), start: '08:00', end: '13:00', capacity: 12 });
  const [opFilter, setOpFilter] = useState('All');

  const today = todayISODate();
  const todayAppts = state.appointments.filter((a) => a.date === today);
  const completed = todayAppts.filter((a) => a.status === 'Completed').length;
  const noShows = todayAppts.filter((a) => a.status === 'No-Show').length;
  const waiting = state.queueTickets.filter((t) => t.status === 'Waiting').length;

  const audits = useMemo(() => state.auditLogs.filter((l) => opFilter === 'All' || l.operation === opFilter), [state.auditLogs, opFilter]);

  const saveUser = (e) => {
    e.preventDefault();
    dispatch({ type: 'ADD_USER', payload: { user: {
      id: uid('u'), name: userForm.name, role: userForm.role,
      specialty: userForm.role === 'Doctor' ? userForm.specialty || 'General Medicine' : undefined,
      facilityId: state.facility.id, active: true,
    } } });
    setAddUser(false); setUserForm({ name: '', role: 'Receptionist', specialty: '' });
  };
  const saveRoster = (e) => {
    e.preventDefault();
    dispatch({ type: 'ADD_ROSTER', payload: { roster: { id: uid('roster'), ...rosterForm } } });
    setAddRoster(false);
  };

  if (view === 'overview') {
    return (
      <div className="space-y-6">
        <SectionHeader title="Facility overview" subtitle={`${state.facility.name} · ${state.facility.department}`} />
        <div className="grid gap-4 sm:grid-cols-4">
          <StatCard label="Today's appointments" value={todayAppts.length} icon={BarChart3} />
          <StatCard label="Completed encounters" value={completed} icon={ShieldCheck} tone="success" />
          <StatCard label="Currently waiting" value={waiting} icon={Activity} tone="amber" />
          <StatCard label="No-shows" value={noShows} icon={Users} tone="neutral" />
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="p-5">
            <SectionHeader title="System health" />
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between rounded-lg border border-line px-3 py-2.5"><span className="text-muted">Connectivity</span><span className={classNames('font-semibold', state.online ? 'text-care-green' : 'text-amber-700')}>{state.online ? 'Online' : 'Offline — local workflows continue'}</span></div>
              <div className="flex items-center justify-between rounded-lg border border-line px-3 py-2.5"><span className="text-muted">Last sync</span><span className="font-semibold">{formatTime(state.lastSync)}</span></div>
              <div className="flex items-center justify-between rounded-lg border border-line px-3 py-2.5"><span className="text-muted">Audit events recorded</span><span className="font-semibold">{state.auditLogs.length}</span></div>
              <div className="flex items-center justify-between rounded-lg border border-line px-3 py-2.5"><span className="text-muted">Edge backup / restore</span><StatusChip status="Pending" label="Outage test required" /></div>
            </div>
            <Button className="mt-4" variant="soft" onClick={() => dispatch({ type: 'SYNC_NOW' })}><RefreshCw size={15} /> Sync now</Button>
          </Card>
          <Card className="p-5">
            <SectionHeader title="Data quality" />
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between"><span className="text-muted">Patients with NIN</span><span className="font-bold">{state.patients.filter((p) => p.nin).length}</span></div>
              <div className="flex items-center justify-between"><span className="text-muted">Temporary IDs</span><span className="font-bold">{state.patients.filter((p) => p.tempId).length}</span></div>
              <div className="flex items-center justify-between"><span className="text-muted">Consent records</span><span className="font-bold">{state.consents.length}</span></div>
              <div className="flex items-center justify-between"><span className="text-muted">Stale medicine listings</span><span className="font-bold text-emergency">{state.medicineListings.filter((m) => Date.now() - new Date(m.submittedAt).getTime() > 7 * 86_400_000).length}</span></div>
            </div>
            <Callout className="mt-4" tone="info" icon={ShieldCheck} title="Offline is not claimed until proven">Local operation is supported here as a demo toggle, but the Phase 1 exit gate requires a full power/network outage and restore test.</Callout>
          </Card>
        </div>
      </div>
    );
  }

  if (view === 'reports') {
    const byStatus = ['Booked', 'Checked-In', 'Waiting', 'In-Consultation', 'Completed', 'Cancelled'].map((s) => ({ s, n: todayAppts.filter((a) => a.status === s).length }));
    const max = Math.max(1, ...byStatus.map((x) => x.n));
    return (
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <SectionHeader title="Appointment status distribution" subtitle="Today at a glance" />
          <div className="space-y-3">
            {byStatus.map(({ s, n }) => (
              <div key={s}>
                <div className="mb-1 flex justify-between text-xs"><span className="text-muted">{s}</span><span className="font-bold">{n}</span></div>
                <div className="h-2.5 overflow-hidden rounded-full bg-canvas"><div className="h-full rounded-full bg-brand" style={{ width: `${(n / max) * 100}%` }} /></div>
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-5">
          <SectionHeader title="Workload by specialty" subtitle="Today's appointments" />
          <div className="space-y-3">
            {state.specialties.map((s) => {
              const n = todayAppts.filter((a) => a.specialty === s).length;
              return (
                <div key={s}>
                  <div className="mb-1 flex justify-between text-xs"><span className="text-muted">{s}</span><span className="font-bold">{n}</span></div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-canvas"><div className="h-full rounded-full bg-care-green" style={{ width: `${(n / Math.max(1, todayAppts.length)) * 100}%` }} /></div>
                </div>
              );
            })}
          </div>
          <p className="mt-4 text-[11px] text-muted">Pilot outcome targets (waiting time, no-shows, documentation time) require a documented baseline before they can be reported as achieved.</p>
        </Card>
      </div>
    );
  }

  if (view === 'staff') {
    return (
      <div className="space-y-5">
        <SectionHeader title="Staff & facility" subtitle="Accounts are role-based and facility-scoped." action={<Button onClick={() => setAddUser(true)}><Plus size={16} /> Add staff account</Button>} />
        <TableShell>
          <thead><tr><Th>Name</Th><Th>Role</Th><Th>Specialty / department</Th><Th>Council no.</Th><Th>Status</Th></tr></thead>
          <tbody>
            {state.users.map((u) => (
              <Tr key={u.id}>
                <Td className="font-semibold">{u.name}</Td>
                <Td><StatusChip status="Booked" label={u.role} /></Td>
                <Td className="text-sm text-muted">{u.specialty || '—'}</Td>
                <Td className="text-sm text-muted">{u.councilNo || '—'}</Td>
                <Td><StatusChip status={u.active === false ? 'Revoked' : 'Active'} /></Td>
              </Tr>
            ))}
          </tbody>
        </TableShell>
        <Callout tone="warning" icon={LockKeyhole} title="Least privilege">A user may hold more than one role only when the facility explicitly authorises it. Sensitive clinical actions always record the acting staff member.</Callout>
        <Modal open={addUser} onClose={() => setAddUser(false)} title="Add staff account">
          <form onSubmit={saveUser} className="grid gap-4">
            <Field label="Full name" required><Input value={userForm.name} onChange={(e) => setUserForm({ ...userForm, name: e.target.value })} required /></Field>
            <Field label="Role" required><Select value={userForm.role} onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}>{['Receptionist', 'Triage Nurse', 'Doctor', 'Pharmacist', 'Administrator'].map((r) => <option key={r}>{r}</option>)}</Select></Field>
            {userForm.role === 'Doctor' && <Field label="Specialty"><Select value={userForm.specialty} onChange={(e) => setUserForm({ ...userForm, specialty: e.target.value })}>{state.specialties.map((s) => <option key={s}>{s}</option>)}</Select></Field>}
            <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setAddUser(false)}>Cancel</Button><Button type="submit">Create account</Button></div>
          </form>
        </Modal>
      </div>
    );
  }

  if (view === 'rosters') {
    return (
      <div className="space-y-5">
        <SectionHeader title="Duty rosters" subtitle="Appointment slots are generated from these rosters." action={<Button onClick={() => setAddRoster(true)}><Plus size={16} /> Add roster entry</Button>} />
        <TableShell>
          <thead><tr><Th>Clinician</Th><Th>Specialty</Th><Th>Date</Th><Th>Hours</Th><Th>Capacity</Th></tr></thead>
          <tbody>
            {state.dutyRosters.map((r) => (
              <Tr key={r.id}>
                <Td className="font-semibold">{state.users.find((u) => u.id === r.staffId)?.name}</Td>
                <Td className="text-sm">{r.specialty}</Td>
                <Td className="text-sm text-muted">{formatDate(r.date)}</Td>
                <Td className="text-sm text-muted">{r.start} – {r.end}</Td>
                <Td className="text-sm">{r.capacity}</Td>
              </Tr>
            ))}
          </tbody>
        </TableShell>
        <Modal open={addRoster} onClose={() => setAddRoster(false)} title="Add duty roster entry">
          <form onSubmit={saveRoster} className="grid gap-4 sm:grid-cols-2">
            <Field label="Clinician" required><Select value={rosterForm.staffId} onChange={(e) => setRosterForm({ ...rosterForm, staffId: e.target.value })}>{state.users.filter((u) => u.role === 'Doctor').map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</Select></Field>
            <Field label="Date" required><Input type="date" value={rosterForm.date} onChange={(e) => setRosterForm({ ...rosterForm, date: e.target.value })} required /></Field>
            <Field label="Start"><Input type="time" value={rosterForm.start} onChange={(e) => setRosterForm({ ...rosterForm, start: e.target.value })} /></Field>
            <Field label="End"><Input type="time" value={rosterForm.end} onChange={(e) => setRosterForm({ ...rosterForm, end: e.target.value })} /></Field>
            <Field label="Capacity"><Input type="number" min="1" value={rosterForm.capacity} onChange={(e) => setRosterForm({ ...rosterForm, capacity: e.target.value })} /></Field>
            <div className="sm:col-span-2 flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setAddRoster(false)}>Cancel</Button><Button type="submit">Save roster</Button></div>
          </form>
        </Modal>
      </div>
    );
  }

  if (view === 'audit') {
    return (
      <div className="space-y-5">
        <SectionHeader title="Audit trail" subtitle="Immutable record of access, changes, exports and administrative actions." action={<div className="flex gap-2">
          <Select value={opFilter} onChange={(e) => setOpFilter(e.target.value)} className="w-auto">{['All', 'INSERT', 'UPDATE', 'SIGN', 'EXPORT', 'LOGIN', 'LOGOUT', 'SYNC'].map((o) => <option key={o}>{o}</option>)}</Select>
          <Button variant="soft" onClick={() => dispatch({ type: 'ADD_TOAST', payload: { message: 'Export event will be logged in the audit trail.', tone: 'info' } })}><Download size={15} /> Export</Button>
        </div>} />
        <Callout tone="info" icon={LockKeyhole} title="Audit records cannot be deleted through ordinary workflows">Exports and admin actions are logged with actor, timestamp, entity, operation and device context.</Callout>
        {audits.length === 0 ? <Card><EmptyState icon={ScrollText} title="No events for this filter" /></Card> : (
          <TableShell>
            <thead><tr><Th>Time</Th><Th>Actor</Th><Th>Role</Th><Th>Operation</Th><Th>Entity</Th><Th>Detail</Th><Th>Context</Th></tr></thead>
            <tbody>
              {audits.map((l) => (
                <Tr key={l.id}>
                  <Td className="whitespace-nowrap text-xs text-muted">{formatDate(l.at)}<span className="block">{formatTime(l.at)}</span></Td>
                  <Td className="text-sm font-semibold">{state.users.find((u) => u.id === l.actor)?.name || l.actor}</Td>
                  <Td className="text-xs text-muted">{l.role}</Td>
                  <Td><StatusChip status={l.operation === 'SIGN' || l.operation === 'EXPORT' ? 'Completed' : 'info'} label={l.operation} /></Td>
                  <Td className="text-sm">{l.entity}</Td>
                  <Td className="text-xs text-muted">{l.detail}</Td>
                  <Td className="text-[10px] text-muted">{l.ip}<span className="block">{l.device}</span></Td>
                </Tr>
              ))}
            </tbody>
          </TableShell>
        )}
      </div>
    );
  }

  // settings
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card className="p-5">
        <SectionHeader title="Facility configuration" />
        <div className="grid gap-3 text-sm sm:grid-cols-2">
          {[['Facility', state.facility.name], ['Code', state.facility.code], ['Department', state.facility.department], ['District', state.facility.district]].map(([k, v]) => (
            <div key={k} className="rounded-lg bg-canvas/60 px-3 py-2"><p className="text-[10px] uppercase tracking-wide text-muted">{k}</p><p className="font-semibold">{v}</p></div>
          ))}
        </div>
        <p className="mt-4 text-[11px] text-muted">Departments, specialties, rosters and permissions are configured here in production.</p>
      </Card>
      <div className="space-y-4">
        <Card className="p-5">
          <div className="flex items-center gap-2"><Settings2 size={17} className="text-brand" /><h3>AI model controls (Phase 2)</h3></div>
          <p className="mt-1 text-xs text-muted">Kill switches are provisioned but inactive until models complete shadow-mode evaluation.</p>
          <div className="mt-3 space-y-2">
            {['Triage Assistant', 'History Summariser', 'Voice Scribe'].map((m) => (
              <div key={m} className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-sm">
                <span>{m}</span><StatusChip status="Revoked" label="Disabled" />
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-5">
          <h3>Demo controls</h3>
          <p className="mt-1 text-xs text-muted">Reset local sample data to its original state.</p>
          <Button className="mt-3" variant="ghost" onClick={() => { if (window.confirm('Reset all demo data?')) dispatch({ type: 'RESET_DEMO' }); }}><Trash2 size={15} className="text-emergency" /> Reset demo data</Button>
        </Card>
        <Callout tone="warning" icon={ShieldCheck} title="Governance">
          DPIA, PDPO registration, DPO appointment, retention and breach procedures are release requirements — not later enhancements.
        </Callout>
      </div>
    </div>
  );
}
