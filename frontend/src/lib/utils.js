export const uid = (prefix = 'id') =>
  `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

export const now = () => new Date().toISOString();

export const formatDate = (iso, opts = {}) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-UG', {
    day: '2-digit', month: 'short', year: 'numeric', ...opts,
  });
};

export const formatTime = (iso) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleTimeString('en-UG', { hour: '2-digit', minute: '2-digit' });
};

export const formatUGX = (n) =>
  `UGX ${Number(n || 0).toLocaleString('en-UG')}`;

export const daysSince = (iso) => {
  if (!iso) return Infinity;
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
};

export const todayISODate = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const ageFromDob = (dob) => {
  if (!dob) return '—';
  const d = new Date(dob);
  const diff = Date.now() - d.getTime();
  return `${Math.floor(diff / (365.25 * 86_400_000))} yrs`;
};

export const humanName = (value) => value?.replace(/_/g, ' ') || '—';

export const initials = (name = '') =>
  name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();

export const classNames = (...parts) => parts.filter(Boolean).join(' ');

export const maskNin = (nin) => {
  if (!nin) return '—';
  const s = String(nin);
  return s.length <= 4 ? '••••' : `••••${s.slice(-4)}`;
};
