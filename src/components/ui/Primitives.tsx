import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

export function Card({
  children,
  className = '',
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className={`card-surface rounded-2xl p-4 ${onClick ? 'cursor-pointer active:scale-[0.99] transition-transform' : ''} ${className}`}
    >
      {children}
    </div>
  );
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
  size?: 'sm' | 'md' | 'lg';
}) {
  const base =
    'inline-flex items-center justify-center gap-2 font-semibold rounded-xl disabled:opacity-45 disabled:pointer-events-none select-none cursor-pointer';
  const sizes = {
    sm: 'text-xs px-3 py-2 min-h-[34px]',
    md: 'text-sm px-4 py-2.5 min-h-[44px]',
    lg: 'text-base px-5 py-3 min-h-[50px]',
  };
  const variants = {
    primary:
      'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-sm shadow-emerald-500/20',
    secondary:
      'bg-[var(--surface-2)] hover:bg-[var(--surface-3)] text-[var(--text)] border border-[var(--border)]',
    outline:
      'bg-transparent hover:bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border-strong)]',
    ghost:
      'bg-transparent hover:bg-[var(--surface-2)] text-[var(--text-muted)]',
    danger:
      'bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/25',
  };
  return (
    <button
      type={type}
      className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Badge({
  children,
  color = 'emerald',
  className = '',
}: {
  children: React.ReactNode;
  color?: 'emerald' | 'sky' | 'amber' | 'rose' | 'violet' | 'indigo' | 'slate';
  className?: string;
}) {
  const map = {
    emerald: 'bg-emerald-500/12 text-emerald-400 border-emerald-500/20',
    sky: 'bg-sky-500/12 text-sky-400 border-sky-500/20',
    amber: 'bg-amber-500/12 text-amber-400 border-amber-500/20',
    rose: 'bg-rose-500/12 text-rose-400 border-rose-500/20',
    violet: 'bg-violet-500/12 text-violet-400 border-violet-500/20',
    indigo: 'bg-indigo-500/12 text-indigo-400 border-indigo-500/20',
    slate: 'bg-[var(--surface-2)] text-[var(--text-muted)] border-[var(--border)]',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${map[color]} ${className}`}
    >
      {children}
    </span>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border transition-colors ${
        checked
          ? 'bg-emerald-500 border-emerald-400'
          : 'bg-[var(--surface-3)] border-[var(--border-strong)]'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-[1px] ${
          checked ? 'translate-x-[21px]' : 'translate-x-[1px]'
        }`}
      />
    </button>
  );
}

export function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-[520px] max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[var(--surface)] border border-[var(--border-strong)] shadow-2xl animate-sheet-up overflow-hidden">
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-[var(--border-strong)] sm:hidden" />
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border)]">
          <div>
            <h2 className="text-base font-bold tracking-tight">{title}</h2>
            {subtitle && (
              <p className="text-xs text-[var(--text-muted)] mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="h-9 w-9 rounded-full flex items-center justify-center bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4 safe-bottom">{children}</div>
      </div>
    </div>
  );
}

export function SafetyBanner({ warnings }: { warnings: string[] }) {
  if (!warnings.length) return null;
  return (
    <div className="rounded-2xl border border-amber-500/25 bg-amber-500/10 p-3.5 text-xs text-amber-200 dark:text-amber-200 leading-relaxed">
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-1 text-[var(--text)]">
          <div className="font-semibold text-amber-400">Health & Safety Note</div>
          {warnings.map((w, i) => (
            <p key={i} className="text-[var(--text-muted)]">
              {w}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}

export function InputField({
  label,
  hint,
  className = '',
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  hint?: string;
}) {
  return (
    <label className={`block space-y-1.5 ${className}`}>
      {label && (
        <span className="text-xs font-medium text-[var(--text-muted)]">{label}</span>
      )}
      <input
        {...props}
        className="w-full min-h-[44px] rounded-xl bg-[var(--surface-2)] border border-[var(--border)] px-3.5 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:outline-none focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/15"
      />
      {hint && <span className="text-[11px] text-[var(--text-subtle)] block">{hint}</span>}
    </label>
  );
}

export function SelectField({
  label,
  options,
  value,
  onChange,
  className = '',
}: {
  label?: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <label className={`block space-y-1.5 ${className}`}>
      {label && (
        <span className="text-xs font-medium text-[var(--text-muted)]">{label}</span>
      )}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full min-h-[44px] rounded-xl bg-[var(--surface-2)] border border-[var(--border)] px-3 text-sm text-[var(--text)] focus:outline-none focus:border-emerald-500/60"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} className="bg-[var(--surface)]">
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  );
}
