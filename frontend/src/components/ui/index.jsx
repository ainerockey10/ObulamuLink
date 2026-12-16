import React, { useEffect } from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { classNames, initials } from '../../lib/utils';
import { statusTone, toneClasses } from '../../design/tokens';
import { useApp } from '../../store/AppStore';

export function Button({ variant = 'primary', size = 'md', className, children, ...props }) {
  const sizes = { sm: 'px-3 py-1.5 text-xs', md: 'px-4 py-2.5 text-sm' };
  return (
    <button
      className={classNames(
        'btn',
        sizes[size],
        variant === 'primary' && 'bg-brand text-white hover:bg-brand-deep',
        variant === 'ghost' && 'border border-line bg-surface text-ink hover:bg-mint',
        variant === 'soft' && 'bg-mint text-brand-deep hover:bg-mint/70',
        variant === 'danger' && 'bg-emergency text-white hover:brightness-95',
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function Card({ className, children, ...props }) {
  return <div className={classNames('card', className)} {...props}>{children}</div>;
}

export function StatusChip({ status, label, className }) {
  const tone = statusTone[status] || 'neutral';
  return (
    <span className={classNames(
      'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap',
      toneClasses[tone], className
    )}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {label || status}
    </span>
  );
}

export function UrgencyChip({ urgency }) {
  const tone = statusTone[urgency] || 'neutral';
  const Icon = urgency === 'Emergency' ? AlertTriangle : urgency === 'Priority' ? Info : CheckCircle2;
  return (
    <span className={classNames(
      'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold',
      toneClasses[tone]
    )}>
      <Icon size={12} /> {urgency}
    </span>
  );
}

export function NINBadge({ status }) {
  return <StatusChip status={status} label={status} />;
}

export function Field({ label, hint, required, children, className }) {
  return (
    <label className={classNames('block', className)}>
      <span className="label">
        {label}{required && <span className="text-emergency"> *</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-muted">{hint}</span>}
    </label>
  );
}

export const Input = (props) => <input {...props} className={classNames('input', props.className)} />;
export const Select = (props) => <select {...props} className={classNames('input', props.className)} />;
export const Textarea = (props) => <textarea {...props} className={classNames('input min-h-[90px] resize-y', props.className)} />;

export function Avatar({ name, size = 'md' }) {
  const s = size === 'sm' ? 'h-8 w-8 text-[11px]' : 'h-10 w-10 text-xs';
  return <span className={classNames('inline-flex items-center justify-center rounded-full bg-mint font-bold text-brand-deep', s)}>{initials(name)}</span>;
}

export function StatCard({ label, value, icon: Icon, tone = 'brand', hint }) {
  const iconTone = {
    brand: 'bg-mint text-brand-deep',
    success: 'bg-emerald-50 text-care-green',
    amber: 'bg-amber-50 text-amber-700',
    emergency: 'bg-red-50 text-emergency',
    neutral: 'bg-slate-100 text-muted',
  }[tone] || 'bg-mint text-brand-deep';
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-muted">{label}</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-ink">{value}</p>
          {hint && <p className="mt-1 text-[11px] text-muted">{hint}</p>}
        </div>
        {Icon && <span className={classNames('grid h-9 w-9 place-items-center rounded-lg', iconTone)}><Icon size={17} /></span>}
      </div>
    </Card>
  );
}

export function SectionHeader({ title, subtitle, action }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2>{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="grid place-items-center px-6 py-12 text-center">
      {Icon && <span className="grid h-12 w-12 place-items-center rounded-full bg-mint text-brand"><Icon size={22} /></span>}
      <h3 className="mt-3">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function TableShell({ children, className }) {
  return (
    <div className={classNames('card overflow-hidden', className)}>
      <div className="thin-scroll overflow-x-auto">
        <table className="w-full text-left text-sm">{children}</table>
      </div>
    </div>
  );
}

export const Th = ({ children, className }) => (
  <th className={classNames('border-b border-line bg-canvas/60 px-4 py-3 text-[11px] font-bold uppercase tracking-wide text-muted', className)}>{children}</th>
);
export const Td = ({ children, className }) => (
  <td className={classNames('border-b border-line/70 px-4 py-3 align-middle last:border-0', className)}>{children}</td>
);
export const Tr = ({ children, className }) => (
  <tr className={classNames('transition hover:bg-mint/40', className)}>{children}</tr>
);

export function Modal({ open, onClose, title, subtitle, children, width = 'max-w-2xl' }) {
  useEffect(() => {
    if (!open) return undefined;
    const handler = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={classNames('thin-scroll max-h-[90vh] w-full overflow-y-auto rounded-xl bg-surface shadow-2xl', width)}>
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
          <div>
            <h2>{title}</h2>
            {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-muted hover:bg-canvas" aria-label="Close dialog"><X size={18} /></button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

const toastIcons = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
};
const toastStyles = {
  success: 'border-emerald-200 bg-emerald-50 text-care-green',
  error: 'border-red-200 bg-red-50 text-emergency',
  warning: 'border-amber-300 bg-amber-50 text-amber-800',
  info: 'border-sky-200 bg-sky-50 text-sky-700',
};

export function Toasts() {
  const { state, dispatch } = useApp();
  useEffect(() => {
    if (!state.toasts.length) return undefined;
    const timers = state.toasts.map((t) => setTimeout(() => dispatch({ type: 'DISMISS_TOAST', payload: { id: t.id } }), 3600));
    return () => timers.forEach(clearTimeout);
  }, [state.toasts, dispatch]);

  return (
    <div className="pointer-events-none fixed right-4 top-4 z-[60] flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2">
      {state.toasts.map((t) => {
        const Icon = toastIcons[t.tone] || Info;
        return (
          <div key={t.id} className={classNames('toast-in pointer-events-auto flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-sm font-medium shadow-card', toastStyles[t.tone] || toastStyles.info)}>
            <Icon size={17} className="mt-0.5 shrink-0" />
            <span className="flex-1">{t.message}</span>
            <button onClick={() => dispatch({ type: 'DISMISS_TOAST', payload: { id: t.id } })} className="opacity-60 hover:opacity-100" aria-label="Dismiss"><X size={15} /></button>
          </div>
        );
      })}
    </div>
  );
}

export function Callout({ tone = 'info', icon: Icon, title, children }) {
  const styles = {
    info: 'border-sky-200 bg-sky-50 text-sky-800',
    warning: 'border-amber-300 bg-amber-50 text-amber-900',
    emergency: 'border-red-200 bg-red-50 text-emergency',
    success: 'border-emerald-200 bg-emerald-50 text-care-green',
  }[tone];
  return (
    <div className={classNames('flex gap-3 rounded-lg border px-4 py-3 text-sm', styles)}>
      {Icon && <Icon size={18} className="mt-0.5 shrink-0" />}
      <div><strong className="block font-bold">{title}</strong>{children && <div className="mt-0.5 opacity-90">{children}</div>}</div>
    </div>
  );
}
