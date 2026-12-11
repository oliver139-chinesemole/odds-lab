/** Small shared UI pieces: stat cards, segmented controls, tabs, progress bars. */
import { useId, type ReactNode } from 'react';
import { ACE_LINES } from '../content/ace';
import { Ace } from './mascot/Ace';

export function StatCard({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  tone?: 'best' | 'mistake';
}) {
  return (
    <div className="rounded-xl border border-border bg-surface p-3">
      <div className="chip-label">{label}</div>
      <div
        className={`num mt-1 text-2xl font-bold ${tone === 'best' ? 'text-best' : tone === 'mistake' ? 'text-mistake' : ''}`}
      >
        {value}
      </div>
      {sub && <div className="mt-0.5 text-xs text-muted">{sub}</div>}
    </div>
  );
}

export function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
  hideLabel,
}: {
  label: string;
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (v: T) => void;
  hideLabel?: boolean;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <span id={id} className={hideLabel ? 'sr-only' : 'chip-label'}>
        {label}
      </span>
      <div
        role="radiogroup"
        aria-labelledby={id}
        className="inline-flex flex-wrap gap-1 rounded-lg bg-surface2 p-1"
      >
        {options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            onClick={() => onChange(o.value)}
            className={`min-h-[36px] rounded-md px-3 text-sm font-semibold ${
              value === o.value ? 'bg-best text-bg' : 'text-ink hover:bg-surface'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function ProgressBar({ value, label }: { value: number; label: string }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      className="h-2 w-full overflow-hidden rounded-full bg-surface2"
    >
      <div className="h-full bg-best transition-[width]" style={{ width: `${value * 100}%` }} />
    </div>
  );
}

export function Section({
  title,
  children,
  id,
  aside,
}: {
  title: ReactNode;
  children: ReactNode;
  id?: string;
  aside?: ReactNode;
}) {
  return (
    <section className="card" id={id} aria-labelledby={id ? `${id}-h` : undefined}>
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <h2 id={id ? `${id}-h` : undefined} className="text-xl font-bold">
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function Callout({
  tone = 'info',
  title,
  children,
}: {
  tone?: 'info' | 'best' | 'mistake' | 'warn';
  title?: ReactNode;
  children: ReactNode;
}) {
  const border =
    tone === 'best'
      ? 'border-best'
      : tone === 'mistake'
        ? 'border-mistake'
        : tone === 'warn'
          ? 'border-warn'
          : 'border-accent';
  return (
    <div className={`rounded-lg border-l-4 ${border} bg-surface2/60 p-3 text-sm`}>
      {title && <div className="mb-1 font-semibold">{title}</div>}
      {children}
    </div>
  );
}

export function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  suffix,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
}) {
  const id = useId();
  return (
    <label htmlFor={id} className="flex flex-col gap-1 text-sm">
      <span className="chip-label">{label}</span>
      <span className="flex items-center gap-1">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          className="num w-full min-w-0 rounded-lg border border-border bg-surface2 px-3 py-2 text-ink"
          value={Number.isFinite(value) ? value : ''}
          min={min}
          max={max}
          step={step}
          onChange={(e) => {
            const v = e.target.valueAsNumber;
            if (Number.isFinite(v))
              onChange(min !== undefined && v < min ? min : max !== undefined && v > max ? max : v);
          }}
        />
        {suffix && <span className="text-muted">{suffix}</span>}
      </span>
    </label>
  );
}

export function Select<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  const id = useId();
  return (
    <label htmlFor={id} className="flex flex-col gap-1 text-sm">
      <span className="chip-label">{label}</span>
      <select
        id={id}
        className="min-h-[44px] rounded-lg border border-border bg-surface2 px-3 text-ink"
        value={String(value)}
        onChange={(e) => {
          const raw = e.target.value;
          const match = options.find((o) => String(o.value) === raw);
          if (match) onChange(match.value);
        }}
      >
        {options.map((o) => (
          <option key={String(o.value)} value={String(o.value)}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Toggle({
  label,
  checked,
  onChange,
  description,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  description?: string;
}) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-3">
      <label htmlFor={id} className="text-sm">
        <span className="font-semibold">{label}</span>
        {description && <span className="block text-muted">{description}</span>}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${checked ? 'bg-best' : 'bg-surface2 ring-1 ring-border'}`}
      >
        <span
          className={`absolute top-1 h-5 w-5 rounded-full bg-ink transition-all ${checked ? 'left-6 bg-bg' : 'left-1'}`}
        />
      </button>
    </div>
  );
}

/** Suspense and worker-busy fallback: Ace shuffling cards. */
export function Loading({ label = ACE_LINES.busy }: { label?: string }) {
  return (
    <div role="status" className="flex flex-col items-center gap-2 py-10 text-center text-muted">
      <Ace size={84} pose="shuffle" mood="thinking" />
      <span>{label}</span>
    </div>
  );
}
