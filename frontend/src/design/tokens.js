// ObulamuLink design tokens — single source of truth, mirrored in tailwind.config.js
// Source: ObulamuLink_PRODUCTION_BLUEPRINT.md §5 (UX and visual design system)

export const colors = {
  primaryTeal: '#087F8C',
  deepTeal: '#075B63',
  healthcareGreen: '#15966A',
  softMint: '#E8F5F1',
  warmAmber: '#F2B544',
  emergencyRed: '#C93636',
  background: '#F5F8FA',
  surfaceWhite: '#FFFFFF',
  mainText: '#172B36',
  secondaryText: '#61727D',
  border: '#DCE5E9',
};

export const toRgb = (hex) => {
  const h = hex.replace('#', '');
  return `${parseInt(h.slice(0, 2), 16)}, ${parseInt(h.slice(2, 4), 16)}, ${parseInt(h.slice(4, 6), 16)}`;
};

// Status colour mapping. Urgency is ALWAYS accompanied by a text label (never colour alone).
export const statusTone = {
  // Appointments / queue
  Booked: 'info',
  Confirmed: 'info',
  'Checked-In': 'brand',
  Waiting: 'amber',
  'In-Consultation': 'brand',
  Completed: 'success',
  Cancelled: 'neutral',
  'No-Show': 'neutral',
  Called: 'amber',
  Skipped: 'neutral',
  // Identity
  'NIRA-Verified': 'success',
  Unverified: 'amber',
  'Temporary-ID': 'info',
  // Urgency (label always shown alongside)
  Emergency: 'emergency',
  Priority: 'amber',
  Routine: 'success',
  // Notes / prescriptions
  Draft: 'neutral',
  Signed: 'success',
  Pending: 'amber',
  'Partially Dispensed': 'info',
  Dispensed: 'success',
  Unavailable: 'emergency',
  // Consent
  Active: 'success',
  Revoked: 'neutral',
  // Sync
  Online: 'success',
  Offline: 'amber',
};

export const toneClasses = {
  brand: 'bg-mint text-brand-deep border-brand/25',
  info: 'bg-sky-50 text-sky-700 border-sky-200',
  success: 'bg-emerald-50 text-care-green border-emerald-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-300',
  emergency: 'bg-red-50 text-emergency border-red-200',
  neutral: 'bg-slate-100 text-muted border-line',
};
