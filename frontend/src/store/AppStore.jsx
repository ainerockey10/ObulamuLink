import React, { createContext, useContext, useEffect, useMemo, useReducer } from 'react';
import { seedState } from '../data/seed';
import { now, uid } from '../lib/utils';

const STORAGE_KEY = 'obulamulink_mvp_v2';

const loadState = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedState;
    const parsed = JSON.parse(raw);
    return { ...seedState, ...parsed, toasts: [] };
  } catch {
    return seedState;
  }
};

const deptPrefix = (dept = '') => {
  if (dept.startsWith('General')) return 'A';
  if (dept.startsWith('Ped')) return 'B';
  if (dept.startsWith('Obst')) return 'C';
  return 'D';
};

const nextToken = (tickets, dept) => {
  const prefix = deptPrefix(dept);
  const nums = tickets
    .filter((t) => t.token?.startsWith(prefix))
    .map((t) => parseInt(t.token.slice(1), 10))
    .filter((n) => !Number.isNaN(n));
  return `${prefix}${String((nums.length ? Math.max(...nums) : 11) + 1).padStart(3, '0')}`;
};

const pushToast = (state, message, tone = 'success') => ({
  ...state,
  toasts: [...state.toasts, { id: uid('toast'), message, tone }],
});

const pushAudit = (state, entry) => {
  const actor = state.currentUser || 'system';
  const role = state.users.find((u) => u.id === actor)?.role || 'System';
  return {
    ...state,
    auditLogs: [
      { id: uid('aud'), at: now(), actor, role, ip: 'local-demo', device: 'MVP browser', ...entry },
      ...state.auditLogs,
    ],
  };
};

function reducer(state, action) {
  const { type, payload = {} } = action;

  switch (type) {
    case 'LOGIN': {
      const user = state.users.find((u) => u.id === payload.userId);
      if (!user) return state;
      const next = pushAudit({ ...state, currentUser: user.id }, {
        operation: 'LOGIN', entity: 'User', recordId: user.id, detail: `${user.role} signed in`,
      });
      return pushToast(next, `Signed in as ${user.name} · ${user.role}`);
    }

    case 'LOGOUT': {
      const next = pushAudit({ ...state, currentUser: null }, {
        operation: 'LOGOUT', entity: 'User', recordId: state.currentUser || 'system', detail: 'Signed out',
      });
      return pushToast(next, 'Signed out securely');
    }

    case 'SET_ONLINE':
      return { ...state, online: payload.online, lastSync: payload.online ? now() : state.lastSync };

    case 'SYNC_NOW': {
      if (!state.online) return pushToast(state, 'Offline — sync queued until connection returns', 'warning');
      const next = pushAudit({ ...state, lastSync: now() }, {
        operation: 'SYNC', entity: 'SyncEvent', recordId: uid('sync'), detail: 'Edge sync completed (idempotent)',
      });
      return pushToast(next, 'Local data synced successfully');
    }

    case 'REGISTER_PATIENT': {
      const { patient, consent } = payload;
      let next = {
        ...state,
        patients: [patient, ...state.patients],
        consents: consent ? [consent, ...state.consents] : state.consents,
      };
      next = pushAudit(next, {
        operation: 'INSERT', entity: 'Patient', recordId: patient.id,
        detail: `Registered — identity status: ${patient.ninStatus}${patient.tempId ? ` (${patient.tempId})` : ''}`,
      });
      if (consent) {
        next = pushAudit(next, {
          operation: 'INSERT', entity: 'Consent', recordId: consent.id,
          detail: `Consent captured — scope: ${consent.scope}`,
        });
      }
      return pushToast(next, `${patient.name} registered${patient.ninStatus === 'Temporary-ID' ? ' with temporary ID' : ''}`);
    }

    case 'CAPTURE_CONSENT': {
      const next = pushAudit({ ...state, consents: [payload.consent, ...state.consents] }, {
        operation: 'INSERT', entity: 'Consent', recordId: payload.consent.id,
        detail: `Consent captured — scope: ${payload.consent.scope}`,
      });
      return pushToast(next, 'Consent captured and recorded');
    }

    case 'REVOKE_CONSENT': {
      const next = pushAudit({
        ...state,
        consents: state.consents.map((c) => c.id === payload.id ? { ...c, revocationAt: now() } : c),
      }, { operation: 'UPDATE', entity: 'Consent', recordId: payload.id, detail: 'Consent revoked' });
      return pushToast(next, 'Consent revoked');
    }

    case 'BOOK_APPOINTMENT': {
      const { appointment } = payload;
      const clash = state.appointments.some(
        (a) => a.clinicianId === appointment.clinicianId && a.date === appointment.date &&
          a.time === appointment.time && !['Cancelled', 'No-Show'].includes(a.status)
      );
      if (clash) {
        return pushToast(state, 'Slot already reserved — choose another time (no double booking)', 'error');
      }
      let next = { ...state, appointments: [...state.appointments, appointment] };
      next = pushAudit(next, {
        operation: 'INSERT', entity: 'Appointment', recordId: appointment.id,
        detail: `Booked ${appointment.date} ${appointment.time} with ${appointment.clinicianId}`,
      });
      next = {
        ...next,
        smsMessages: [{
          id: uid('sms'), to: state.patients.find((p) => p.id === appointment.patientId)?.phone || '—',
          message: `ObulamuLink: Appointment confirmed for ${appointment.date} at ${appointment.time}, ${appointment.specialty}.`,
          status: state.online ? 'Queued' : 'Pending', createdAt: now(),
        }, ...next.smsMessages],
      };
      return pushToast(next, 'Appointment booked · confirmation SMS queued');
    }

    case 'CANCEL_APPOINTMENT': {
      const next = pushAudit({
        ...state,
        appointments: state.appointments.map((a) => a.id === payload.id ? { ...a, status: 'Cancelled' } : a),
        queueTickets: state.queueTickets.map((t) => t.appointmentId === payload.id ? { ...t, status: 'Skipped' } : t),
      }, { operation: 'UPDATE', entity: 'Appointment', recordId: payload.id, detail: 'Appointment cancelled' });
      return pushToast(next, 'Appointment cancelled');
    }

    case 'CHECK_IN': {
      const appt = state.appointments.find((a) => a.id === payload.id);
      if (!appt) return state;
      if (['Checked-In', 'Waiting', 'In-Consultation', 'Completed'].includes(appt.status)) {
        return pushToast(state, 'Patient is already checked in', 'warning');
      }
      const token = nextToken(state.queueTickets, appt.specialty);
      const ticket = {
        id: uid('qt'), appointmentId: appt.id, patientId: appt.patientId, token,
        department: appt.specialty, status: 'Waiting', createdAt: now(), calledAt: null,
      };
      let next = {
        ...state,
        appointments: state.appointments.map((a) => a.id === appt.id ? { ...a, status: 'Checked-In', checkInAt: now() } : a),
        queueTickets: [...state.queueTickets, ticket],
      };
      next = pushAudit(next, {
        operation: 'INSERT', entity: 'QueueTicket', recordId: ticket.id,
        detail: `Check-in complete — token ${token} issued`,
      });
      return pushToast(next, `Checked in · queue token ${token}`);
    }

    case 'CALL_NEXT': {
      const ticket = state.queueTickets.find((t) => t.department === payload.department && t.status === 'Waiting');
      if (!ticket) return pushToast(state, 'No patients waiting in this queue', 'warning');
      let next = {
        ...state,
        queueTickets: state.queueTickets.map((t) => t.id === ticket.id ? { ...t, status: 'Called', calledAt: now() } : t),
        appointments: state.appointments.map((a) => a.id === ticket.appointmentId ? { ...a, status: 'In-Consultation' } : a),
      };
      next = pushAudit(next, {
        operation: 'UPDATE', entity: 'QueueTicket', recordId: ticket.id, detail: `Token ${ticket.token} called to consultation`,
      });
      return pushToast(next, `Token ${ticket.token} called`);
    }

    case 'COMPLETE_QUEUE': {
      let next = {
        ...state,
        queueTickets: state.queueTickets.map((t) => t.id === payload.id ? { ...t, status: 'Completed' } : t),
        appointments: state.appointments.map((a) => a.id === payload.appointmentId ? { ...a, status: 'Completed' } : a),
      };
      next = pushAudit(next, { operation: 'UPDATE', entity: 'QueueTicket', recordId: payload.id, detail: 'Encounter completed' });
      return pushToast(next, 'Consultation completed');
    }

    case 'RECORD_TRIAGE': {
      const { appointmentId, patientId, vitals, symptoms, urgency, urgencyReason, overridden } = payload;
      const existing = state.encounters.find((e) => e.appointmentId === appointmentId && e.status === 'Draft');
      const encounter = existing
        ? { ...existing, vitals, symptoms, urgency, urgencyReason, triageBy: state.currentUser, triageAt: now() }
        : {
            id: uid('enc'), patientId, appointmentId, clinicianId: null, checkInAt: now(),
            vitals, symptoms, urgency, urgencyReason, triageBy: state.currentUser, triageAt: now(),
            soap: { subjective: '', objective: '', assessment: '', plan: '' }, diagnosis: [],
            status: 'Draft', signedAt: null, createdAt: now(),
          };
      let next = {
        ...state,
        encounters: existing
          ? state.encounters.map((e) => e.id === existing.id ? encounter : e)
          : [encounter, ...state.encounters],
        appointments: state.appointments.map((a) => a.id === appointmentId && a.status === 'Checked-In'
          ? { ...a, status: 'Waiting' } : a),
      };
      next = pushAudit(next, {
        operation: existing ? 'UPDATE' : 'INSERT', entity: 'Encounter', recordId: encounter.id,
        detail: `Triage recorded — urgency: ${urgency}${overridden ? ` (nurse override: ${urgencyReason})` : ''}`,
      });
      return pushToast(next, `Triage saved · ${urgency}${overridden ? ' (override recorded)' : ''}`);
    }

    case 'SAVE_NOTE': {
      const next = pushAudit({
        ...state,
        encounters: state.encounters.map((e) => e.id === payload.id ? { ...e, soap: payload.soap, diagnosis: payload.diagnosis || e.diagnosis } : e),
      }, { operation: 'UPDATE', entity: 'Encounter', recordId: payload.id, detail: 'SOAP note saved as draft' });
      return pushToast(next, 'Draft saved');
    }

    case 'SIGN_NOTE': {
      const encounter = state.encounters.find((e) => e.id === payload.id);
      if (!encounter) return state;
      const next = pushAudit({
        ...state,
        encounters: state.encounters.map((e) => e.id === payload.id ? { ...e, status: 'Signed', signedAt: now() } : e),
      }, { operation: 'SIGN', entity: 'Encounter', recordId: payload.id, detail: 'Clinical note digitally signed' });
      return pushToast(next, 'Note signed — clinical record is now final');
    }

    case 'CREATE_LAB_ORDER': {
      const next = pushAudit({ ...state, labOrders: [payload.order, ...state.labOrders] }, {
        operation: 'INSERT', entity: 'Order', recordId: payload.order.id, detail: `Lab order: ${payload.order.testCode}`,
      });
      return pushToast(next, `${payload.order.testCode} ordered`);
    }

    case 'UPDATE_LAB_RESULT': {
      const next = pushAudit({
        ...state,
        labOrders: state.labOrders.map((o) => o.id === payload.id ? {
          ...o, result: payload.result, status: 'Result Available', verifiedBy: state.currentUser, verifiedAt: now(),
        } : o),
      }, { operation: 'UPDATE', entity: 'Result', recordId: payload.id, detail: 'Lab result recorded and verified' });
      return pushToast(next, 'Lab result recorded');
    }

    case 'CREATE_PRESCRIPTION': {
      const next = pushAudit({ ...state, prescriptions: [payload.prescription, ...state.prescriptions] }, {
        operation: 'INSERT', entity: 'Prescription', recordId: payload.prescription.id,
        detail: `Prescription sent to ${payload.prescription.targetPharmacy}`,
      });
      return pushToast(next, 'Prescription sent to pharmacy');
    }

    case 'DISPENSE': {
      const next = pushAudit({
        ...state,
        prescriptions: state.prescriptions.map((p) => p.id === payload.id ? {
          ...p, status: payload.status, dispensedAt: now(), dispensedBy: state.currentUser,
        } : p),
      }, { operation: 'UPDATE', entity: 'Prescription', recordId: payload.id, detail: `Dispensing status: ${payload.status}` });
      return pushToast(next, `Prescription marked ${payload.status.toLowerCase()}`);
    }

    case 'SAVE_LISTING': {
      const exists = state.medicineListings.some((m) => m.id === payload.listing.id);
      let next = {
        ...state,
        medicineListings: exists
          ? state.medicineListings.map((m) => m.id === payload.listing.id ? payload.listing : m)
          : [payload.listing, ...state.medicineListings],
      };
      next = pushAudit(next, {
        operation: exists ? 'UPDATE' : 'INSERT', entity: 'MedicineListing', recordId: payload.listing.id,
        detail: `Stock/price updated — ${payload.listing.generic} ${payload.listing.strength}`,
      });
      return pushToast(next, 'Listing updated — timestamp refreshed');
    }

    case 'ADD_ROSTER': {
      const next = pushAudit({ ...state, dutyRosters: [...state.dutyRosters, payload.roster] }, {
        operation: 'INSERT', entity: 'DutyRoster', recordId: payload.roster.id, detail: 'Clinician duty roster entry added',
      });
      return pushToast(next, 'Duty roster updated');
    }

    case 'ADD_USER': {
      const next = pushAudit({ ...state, users: [...state.users, payload.user] }, {
        operation: 'INSERT', entity: 'User', recordId: payload.user.id, detail: `Account created — role: ${payload.user.role}`,
      });
      return pushToast(next, 'Staff account created');
    }

    case 'ADD_TOAST':
      return pushToast(state, payload.message, payload.tone);

    case 'DISMISS_TOAST':
      return { ...state, toasts: state.toasts.filter((t) => t.id !== payload.id) };

    case 'RESET_DEMO':
      return pushToast({ ...seedState, currentUser: null }, 'Demo data reset', 'warning');

    default:
      return state;
  }
}

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);

  useEffect(() => {
    try {
      const { toasts, ...persistable } = state;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(persistable));
    } catch {
      /* storage unavailable — app still works in memory */
    }
  }, [state]);

  const value = useMemo(() => {
    const user = state.users.find((u) => u.id === state.currentUser) || null;
    return { state, dispatch, user };
  }, [state]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
