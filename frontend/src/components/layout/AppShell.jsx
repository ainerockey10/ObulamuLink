import React, { useState } from 'react';
import {
  Activity, BarChart3, CalendarDays, CalendarPlus, ChevronDown, ClipboardList,
  FileHeart, FlaskConical, HelpCircle, Home, LayoutDashboard, ListOrdered, LogOut,
  Menu, Package, Pill, RefreshCw, ScrollText, Settings, ShieldCheck, Stethoscope,
  UserPlus, Users, Wifi, WifiOff, X,
} from 'lucide-react';
import { classNames, formatTime, humanName } from '../../lib/utils';
import { useApp } from '../../store/AppStore';
import { Avatar, Button } from '../ui';

// Role-aware navigation — users see only modules they are authorised to use.
export const NAV = {
  Patient: [
    { key: 'home', label: 'Home', icon: Home },
    { key: 'book', label: 'Book appointment', icon: CalendarPlus },
    { key: 'appointments', label: 'My appointments', icon: CalendarDays },
    { key: 'records', label: 'My health records', icon: FileHeart },
    { key: 'results', label: 'Lab results', icon: FlaskConical },
    { key: 'medicines', label: 'Medicines & prices', icon: Pill },
    { key: 'consent', label: 'Consent & privacy', icon: ShieldCheck },
    { key: 'help', label: 'Help', icon: HelpCircle },
  ],
  Receptionist: [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'registration', label: 'Patient registration', icon: UserPlus },
    { key: 'appointments', label: 'Appointments', icon: CalendarDays },
    { key: 'queue', label: 'Live queue', icon: ListOrdered },
  ],
  'Triage Nurse': [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'queue', label: 'Live queue', icon: ListOrdered },
    { key: 'triage', label: 'Triage', icon: Activity },
  ],
  Doctor: [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'queue', label: 'My queue', icon: ListOrdered },
    { key: 'consultations', label: 'Consultations', icon: Stethoscope },
    { key: 'lab', label: 'Lab orders/results', icon: FlaskConical },
    { key: 'prescriptions', label: 'Prescriptions', icon: ClipboardList },
  ],
  Pharmacist: [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'prescriptions', label: 'Prescriptions', icon: ClipboardList },
    { key: 'dispensing', label: 'Dispensing', icon: Pill },
    { key: 'stock', label: 'Stock & prices', icon: Package },
  ],
  Administrator: [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'reports', label: 'Reports', icon: BarChart3 },
    { key: 'staff', label: 'Staff & facility', icon: Users },
    { key: 'rosters', label: 'Duty rosters', icon: CalendarDays },
    { key: 'audit', label: 'Audit logs', icon: ScrollText },
    { key: 'settings', label: 'Settings', icon: Settings },
  ],
};

export default function AppShell({ activeView, onNavigate, children }) {
  const { state, dispatch, user } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const items = NAV[user?.role] || [];

  const go = (key) => {
    onNavigate(key);
    setMobileOpen(false);
  };

  return (
    <div className="flex h-screen overflow-hidden bg-canvas">
      {/* Sidebar */}
      <aside className={classNames(
        'fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col border-r border-line bg-surface transition-transform lg:static lg:translate-x-0',
        mobileOpen ? 'translate-x-0' : '-translate-x-full'
      )}>
        <div className="flex items-center gap-3 border-b border-line px-5 py-4">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand text-white shadow-sm">
            <Activity size={20} strokeWidth={2.4} />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-extrabold tracking-tight text-ink">Obulamu<span className="text-brand">Link</span></p>
            <p className="truncate text-[10px] font-medium uppercase tracking-wider text-muted">Outpatient care · MVP</p>
          </div>
          <button className="ml-auto text-muted lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={18} /></button>
        </div>

        <nav className="thin-scroll flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
          <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-widest text-muted/80">Workspace</p>
          {items.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => go(key)}
              className={classNames(
                'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition',
                activeView === key ? 'bg-mint text-brand-deep' : 'text-ink/80 hover:bg-canvas'
              )}
            >
              <Icon size={17} className={activeView === key ? 'text-brand' : 'text-muted'} />
              <span className="flex-1">{label}</span>
              {activeView === key && <span className="h-1.5 w-1.5 rounded-full bg-brand" />}
            </button>
          ))}
        </nav>

        <div className="border-t border-line p-3">
          <div className="rounded-lg bg-canvas px-3 py-2.5">
            <p className="text-[11px] font-semibold text-ink">{state.facility.name}</p>
            <p className="mt-0.5 text-[10px] text-muted">{state.facility.department}</p>
          </div>
          <p className="mt-3 px-1 text-[10px] text-muted">Phase 1 · Deterministic core<br />No AI in the critical path</p>
        </div>
      </aside>

      {mobileOpen && <div className="fixed inset-0 z-30 bg-ink/30 lg:hidden" onClick={() => setMobileOpen(false)} />}

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center gap-3 border-b border-line bg-surface px-4 sm:px-6">
          <button className="rounded-lg p-2 text-muted hover:bg-canvas lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu size={20} /></button>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ink">{humanName(user?.role)} workspace</p>
            <p className="truncate text-[11px] text-muted">{state.facility.name} · {state.facility.district}</p>
          </div>

          <div className="hidden items-center gap-2 sm:flex">
            <span className={classNames(
              'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold',
              state.online ? 'border-emerald-200 bg-emerald-50 text-care-green' : 'border-amber-300 bg-amber-50 text-amber-800'
            )}>
              {state.online ? <Wifi size={12} /> : <WifiOff size={12} />}
              {state.online ? 'Online' : 'Offline'}
            </span>
            <span className="hidden text-[11px] text-muted md:inline">Last sync {formatTime(state.lastSync)}</span>
            <button
              onClick={() => dispatch({ type: 'SYNC_NOW' })}
              className="rounded-lg border border-line p-2 text-muted hover:bg-canvas hover:text-brand"
              title="Sync now"
            >
              <RefreshCw size={15} />
            </button>
            <button
              onClick={() => dispatch({ type: 'SET_ONLINE', payload: { online: !state.online } })}
              className="hidden rounded-lg border border-line px-2.5 py-2 text-[11px] font-semibold text-muted hover:bg-canvas md:block"
              title="Toggle simulated connectivity (demo)"
            >
              {state.online ? 'Simulate outage' : 'Restore connection'}
            </button>
          </div>

          <div className="relative">
            <button onClick={() => setUserOpen((v) => !v)} className="flex items-center gap-2 rounded-lg p-1 hover:bg-canvas">
              <Avatar name={user?.name || 'User'} size="sm" />
              <span className="hidden text-left sm:block">
                <span className="block text-xs font-semibold text-ink">{user?.name}</span>
                <span className="block text-[10px] text-muted">{user?.role}</span>
              </span>
              <ChevronDown size={14} className="text-muted" />
            </button>
            {userOpen && (
              <div className="absolute right-0 top-full z-50 mt-2 w-56 rounded-xl border border-line bg-surface p-1.5 shadow-card">
                <div className="border-b border-line px-3 py-2">
                  <p className="text-xs font-semibold text-ink">{user?.name}</p>
                  <p className="text-[10px] text-muted">{user?.role} · {state.facility.code}</p>
                </div>
                <button
                  onClick={() => dispatch({ type: 'LOGOUT' })}
                  className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-emergency hover:bg-red-50"
                >
                  <LogOut size={15} /> Sign out
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="thin-scroll flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-6 lg:px-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
