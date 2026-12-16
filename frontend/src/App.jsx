import React, { useEffect, useState } from 'react';
import { useApp } from './store/AppStore';
import AppShell, { NAV } from './components/layout/AppShell';
import { Toasts } from './components/ui';
import Login from './modules/auth/Login';
import PatientPortal from './modules/patient/PatientPortal';
import Reception from './modules/reception/Reception';
import Triage from './modules/triage/Triage';
import Doctor from './modules/doctor/Doctor';
import Pharmacy from './modules/pharmacy/Pharmacy';
import Admin from './modules/admin/Admin';

const MODULES = {
  Patient: PatientPortal,
  Receptionist: Reception,
  'Triage Nurse': Triage,
  Doctor: Doctor,
  Pharmacist: Pharmacy,
  Administrator: Admin,
};

export default function App() {
  const { user } = useApp();
  const [activeView, setActiveView] = useState(() => NAV[user?.role]?.[0]?.key || 'home');

  useEffect(() => {
    setActiveView(NAV[user?.role]?.[0]?.key || 'home');
  }, [user?.role]);

  if (!user) {
    return <><Login /><Toasts /></>;
  }

  const Module = MODULES[user.role];
  return (
    <>
      <AppShell activeView={activeView} onNavigate={setActiveView}>
        <Module view={activeView} onNavigate={setActiveView} />
      </AppShell>
      <Toasts />
    </>
  );
}
