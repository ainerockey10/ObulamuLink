import React, { useMemo, useState } from 'react';
import { AlertTriangle, CalendarPlus, Clock, Flag, MapPin, Search, ShieldCheck } from 'lucide-react';
import { useApp } from '../../store/AppStore';
import { daysSince, formatDate, formatTime, formatUGX, uid } from '../../lib/utils';
import { Button, Callout, Card, EmptyState, Field, Input, Modal, Select, StatusChip, Textarea, Th, Td, Tr, TableShell } from '../../components/ui';

const slotsFor = (roster, appointments, clinicianId, date) => {
  if (!roster) return [];
  const out = [];
  const [sh, sm] = roster.start.split(':').map(Number);
  const [eh, em] = roster.end.split(':').map(Number);
  for (let mins = sh * 60 + sm; mins < eh * 60; mins += 30) {
    const time = `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
    const taken = appointments.some(
      (a) => a.clinicianId === clinicianId && a.date === date && a.time === time && !['Cancelled', 'No-Show'].includes(a.status)
    );
    out.push({ time, taken });
  }
  return out;
};

export function BookingForm({ defaultPatientId, onDone, compact = false }) {
  const { state, dispatch } = useApp();
  const [patientId, setPatientId] = useState(defaultPatientId || '');
  const [specialty, setSpecialty] = useState('');
  const [clinicianId, setClinicianId] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');

  const clinicians = useMemo(() => {
    const ids = state.dutyRosters.map((r) => r.staffId);
    return state.users.filter((u) => u.role === 'Doctor' && ids.includes(u.id));
  }, [state.dutyRosters, state.users]);

  const rosters = state.dutyRosters;
  const availableDates = [...new Set(rosters.map((r) => r.date))].sort();
  const roster = rosters.find((r) => r.staffId === clinicianId && r.date === date && (!specialty || r.specialty === specialty));
  const slots = slotsFor(roster, state.appointments, clinicianId, date);

  const submit = (e) => {
    e.preventDefault();
    if (!patientId || !clinicianId || !date || !time) return;
    const clinician = state.users.find((u) => u.id === clinicianId);
    const appointment = {
      id: uid('appt'), patientId, clinicianId, specialty: clinician.specialty,
      date, time, status: 'Booked', smsStatus: 'Queued', checkInAt: null, createdAt: new Date().toISOString(),
    };
    dispatch({ type: 'BOOK_APPOINTMENT', payload: { appointment } });
    setTime('');
    onDone?.();
  };

  return (
    <form onSubmit={submit} className={compact ? 'space-y-4' : 'grid gap-5 lg:grid-cols-2'}>
      <div className="space-y-4">
        <Field label="Patient" required hint="Search by name, phone, NIN or temporary ID in the patient portal.">
          <Select value={patientId} onChange={(e) => setPatientId(e.target.value)} required>
            <option value="">Select a registered patient…</option>
            {state.patients.map((p) => (
              <option key={p.id} value={p.id}>{p.name} · {p.ninStatus === 'Temporary-ID' ? p.tempId : 'NIN (unverified)'}</option>
            ))}
          </Select>
        </Field>

        <Field label="Specialty / department" required>
          <Select value={specialty} onChange={(e) => { setSpecialty(e.target.value); setClinicianId(''); setDate(''); setTime(''); }} required>
            <option value="">Select a specialty…</option>
            {state.specialties.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
        </Field>

        <Field label="Clinician" required hint="Shown only where a duty roster exists for the selected day.">
          <Select value={clinicianId} onChange={(e) => { setClinicianId(e.target.value); setDate(''); setTime(''); }} required>
            <option value="">Select a clinician…</option>
            {clinicians.filter((u) => !specialty || u.specialty === specialty).map((u) => (
              <option key={u.id} value={u.id}>{u.name} · {u.specialty}</option>
            ))}
          </Select>
        </Field>
      </div>

      <div className="space-y-4">
        <Field label="Date" required>
          <Select value={date} onChange={(e) => { setDate(e.target.value); setTime(''); }} required>
            <option value="">Select a day…</option>
            {availableDates.map((d) => <option key={d} value={d}>{formatDate(d, { weekday: 'long' })}</option>)}
          </Select>
        </Field>

        <div>
          <span className="label">Available slot <span className="text-emergency">*</span></span>
          {!clinicianId || !date ? (
            <div className="rounded-lg border border-dashed border-line bg-canvas/60 px-4 py-6 text-center text-xs text-muted">
              Choose a clinician and date to see duty-roster availability.
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-2">
              {slots.map(({ time: t, taken }) => (
                <button
                  type="button"
                  key={t}
                  disabled={taken}
                  onClick={() => setTime(t)}
                  className={`rounded-lg border px-2 py-2 text-xs font-semibold transition ${
                    taken ? 'cursor-not-allowed border-line bg-canvas text-muted/60 line-through'
                      : time === t ? 'border-brand bg-brand text-white'
                        : 'border-line bg-surface text-ink hover:border-brand/50 hover:bg-mint'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          )}
          <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted"><Clock size={12} /> Slots reflect the clinical duty roster. Reserved slots are blocked to prevent double booking.</p>
        </div>

        <Callout tone="info" icon={ShieldCheck} title="Assisted booking is supported">
          Reception can book on behalf of any patient, including walk-ins and people without smartphones.
        </Callout>

        <Button type="submit" className="w-full" disabled={!patientId || !clinicianId || !date || !time}>
          <CalendarPlus size={16} /> Confirm appointment
        </Button>
      </div>
    </form>
  );
}

export function PatientSearch({ onSelect, placeholder = 'Search name, phone, NIN or temporary ID…' }) {
  const { state } = useApp();
  const [q, setQ] = useState('');
  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return state.patients.slice(0, 8);
    return state.patients.filter((p) =>
      [p.name, p.phone, p.nin, p.tempId].some((v) => v?.toLowerCase().includes(term))
    );
  }, [q, state.patients]);

  return (
    <div>
      <div className="relative">
        <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <Input className="pl-10" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} />
      </div>
      <div className="thin-scroll mt-2 max-h-80 space-y-1.5 overflow-y-auto">
        {results.length === 0 && <p className="px-3 py-6 text-center text-sm text-muted">No matching patient found.</p>}
        {results.map((p) => (
          <button key={p.id} onClick={() => onSelect(p)} className="flex w-full items-center gap-3 rounded-lg border border-line bg-surface px-3 py-2.5 text-left hover:border-brand/40 hover:bg-mint/50">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-mint text-xs font-bold text-brand-deep">
              {p.name.split(' ').map((x) => x[0]).slice(0, 2).join('')}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-ink">{p.name}</span>
              <span className="block truncate text-[11px] text-muted">{p.phone} · {p.ninStatus === 'Temporary-ID' ? p.tempId : 'NIN on file'}</span>
            </span>
            <StatusChip status={p.ninStatus} />
          </button>
        ))}
      </div>
    </div>
  );
}

export function MedicinePriceTable({ editable = false }) {
  const { state, dispatch } = useApp();
  const [q, setQ] = useState('');
  const [showStale, setShowStale] = useState(false);
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState({});

  const filtered = useMemo(() => state.medicineListings.filter((m) => {
    const term = q.trim().toLowerCase();
    const match = !term || [m.generic, m.brand, m.strength, m.form, m.pharmacy].some((v) => v?.toLowerCase().includes(term));
    return match && (showStale || daysSince(m.submittedAt) <= 7);
  }), [state.medicineListings, q, showStale]);

  const prices = filtered.map((m) => m.priceUgx).sort((a, b) => a - b);
  const stats = prices.length ? {
    min: prices[0], max: prices[prices.length - 1],
    median: prices.length % 2 ? prices[(prices.length - 1) / 2] : Math.round((prices[prices.length / 2 - 1] + prices[prices.length / 2]) / 2),
  } : null;

  const save = (e) => {
    e.preventDefault();
    dispatch({ type: 'SAVE_LISTING', payload: { listing: { ...editing, ...draft, submittedAt: new Date().toISOString() } } });
    setEditing(null);
    setDraft({});
  };

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[240px] flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <Input className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search generic name, strength or dosage form…" />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-muted">
            <input type="checkbox" checked={showStale} onChange={(e) => setShowStale(e.target.checked)} className="accent-brand" />
            Show stale listings (&gt;7 days)
          </label>
        </div>

        {stats && (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              ['Minimum', stats.min], ['Median', stats.median], ['Maximum', stats.max],
            ].map(([label, value]) => (
              <div key={label} className="rounded-lg border border-line bg-canvas/60 px-4 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{label} price</p>
                <p className="mt-1 text-lg font-bold text-ink">{formatUGX(value)}</p>
              </div>
            ))}
          </div>
        )}
        <p className="mt-3 text-[11px] text-muted">
          <MapPin size={12} className="mr-1 inline" /> Prices are from participating licensed pharmacies within the district.
          Every listing shows its source and last verification time. Listing a medicine does not imply it is safe or suitable for you.
        </p>
      </Card>

      {filtered.length === 0 ? (
        <Card><EmptyState icon={Search} title="No current listings" description="Try a different medicine name, or enable stale listings." /></Card>
      ) : (
        <TableShell>
          <thead><tr>
            <Th>Medicine</Th><Th>Pharmacy (licensed)</Th><Th>Pack</Th><Th>Stock</Th><Th>Price (UGX)</Th><Th>Last updated</Th><Th />
          </tr></thead>
          <tbody>
            {filtered.map((m) => {
              const stale = daysSince(m.submittedAt) > 7;
              return (
                <Tr key={m.id}>
                  <Td>
                    <p className="font-semibold text-ink">{m.generic} {m.strength}</p>
                    <p className="text-[11px] text-muted">{m.brand} · {m.form} · NDA {m.ndaCode}</p>
                  </Td>
                  <Td><span className="text-sm">{m.pharmacy}</span><span className="mt-0.5 block text-[10px] text-care-green">NDA-validated</span></Td>
                  <Td className="text-sm text-muted">{m.package}</Td>
                  <Td><StatusChip status={m.stock > 20 ? 'Completed' : 'Pending'} label={m.stock > 20 ? 'In stock' : 'Low stock'} /></Td>
                  <Td className="font-bold text-ink">{formatUGX(m.priceUgx)}</Td>
                  <Td>
                    <span className={`text-xs ${stale ? 'text-emergency' : 'text-muted'}`}>{formatDate(m.submittedAt)}</span>
                    <span className="block text-[10px] text-muted">{formatTime(m.submittedAt)}</span>
                  </Td>
                  <Td>
                    {editable ? (
                      <Button size="sm" variant="ghost" onClick={() => { setEditing(m); setDraft({ stock: m.stock, priceUgx: m.priceUgx }); }}>Update</Button>
                    ) : (
                      <Button size="sm" variant="ghost" onClick={() => dispatch({ type: 'ADD_TOAST', payload: { message: 'Report submitted — the listing will be reviewed.', tone: 'info' } })}>Report</Button>
                    )}
                  </Td>
                </Tr>
              );
            })}
          </tbody>
        </TableShell>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title="Update stock & price" subtitle="Submitting refreshes the verification timestamp.">
        {editing && (
          <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
            <Field label="Stock quantity" required><Input type="number" min="0" value={draft.stock ?? ''} onChange={(e) => setDraft({ ...draft, stock: e.target.value })} required /></Field>
            <Field label="Unit price (UGX)" required><Input type="number" min="0" value={draft.priceUgx ?? ''} onChange={(e) => setDraft({ ...draft, priceUgx: e.target.value })} required /></Field>
            <div className="sm:col-span-2">
              <Callout tone="warning" icon={AlertTriangle} title="Seven-day rule">
                Listings not refreshed within seven days are automatically hidden from patients.
              </Callout>
            </div>
            <div className="sm:col-span-2 flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="submit">Save listing</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
