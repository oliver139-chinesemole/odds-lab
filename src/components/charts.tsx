/** Thin Recharts wrappers with the site's colors (CSS variables, so both themes work). */
import type { ReactNode } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export const C = {
  ink: 'rgb(var(--ink))',
  muted: 'rgb(var(--muted))',
  grid: 'rgb(var(--border))',
  best: 'rgb(var(--best))',
  mistake: 'rgb(var(--mistake))',
  accent: 'rgb(var(--accent))',
  surface: 'rgb(var(--surface))',
};

const tooltipStyle = { background: C.surface, border: `1px solid ${C.grid}`, borderRadius: 8, color: C.ink };

export function ChartFrame({
  label,
  children,
  height = 240,
}: {
  label: string;
  children: ReactNode;
  height?: number;
}) {
  return (
    <figure aria-label={label} className="w-full">
      <div style={{ height }} className="w-full">
        <ResponsiveContainer width="100%" height="100%">
          {children as React.ReactElement}
        </ResponsiveContainer>
      </div>
    </figure>
  );
}

export function SimpleLine({
  data,
  x,
  lines,
  reference,
  label,
  yDomain,
  height,
  yFormat,
  xLabel,
}: {
  data: Record<string, number>[];
  x: string;
  lines: { key: string; name: string; color?: string; dashed?: boolean }[];
  reference?: { y: number; label: string };
  label: string;
  yDomain?: [number | 'auto', number | 'auto'];
  height?: number;
  yFormat?: (v: number) => string;
  xLabel?: string;
}) {
  return (
    <ChartFrame label={label} height={height}>
      <LineChart data={data} margin={{ top: 8, right: 12, bottom: xLabel ? 18 : 4, left: 0 }}>
        <CartesianGrid stroke={C.grid} strokeDasharray="3 3" />
        <XAxis
          dataKey={x}
          stroke={C.muted}
          tick={{ fill: C.muted, fontSize: 12 }}
          label={
            xLabel
              ? { value: xLabel, position: 'insideBottom', offset: -10, fill: C.muted, fontSize: 12 }
              : undefined
          }
        />
        <YAxis
          stroke={C.muted}
          tick={{ fill: C.muted, fontSize: 12 }}
          domain={yDomain ?? ['auto', 'auto']}
          tickFormatter={yFormat}
          width={56}
        />
        <Tooltip
          contentStyle={tooltipStyle}
          formatter={(v) => (yFormat && typeof v === 'number' ? yFormat(v) : String(v))}
        />
        {reference && (
          <ReferenceLine
            y={reference.y}
            stroke={C.accent}
            strokeDasharray="6 4"
            label={{ value: reference.label, fill: C.accent, fontSize: 12, position: 'insideTopRight' }}
          />
        )}
        {lines.map((l) => (
          <Line
            key={l.key}
            type="monotone"
            dataKey={l.key}
            name={l.name}
            stroke={l.color ?? C.best}
            dot={false}
            strokeWidth={2}
            strokeDasharray={l.dashed ? '5 4' : undefined}
            isAnimationActive={false}
          />
        ))}
      </LineChart>
    </ChartFrame>
  );
}

export function SimpleBars({
  data,
  x,
  bars,
  label,
  height,
  yFormat,
}: {
  data: Record<string, number | string>[];
  x: string;
  bars: { key: string; name: string; color?: string }[];
  label: string;
  height?: number;
  yFormat?: (v: number) => string;
}) {
  return (
    <ChartFrame label={label} height={height}>
      <BarChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
        <CartesianGrid stroke={C.grid} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey={x} stroke={C.muted} tick={{ fill: C.muted, fontSize: 12 }} />
        <YAxis stroke={C.muted} tick={{ fill: C.muted, fontSize: 12 }} tickFormatter={yFormat} width={56} />
        <Tooltip
          contentStyle={tooltipStyle}
          cursor={{ fill: 'rgb(var(--surface-2))' }}
          formatter={(v) => (yFormat && typeof v === 'number' ? yFormat(v) : String(v))}
        />
        {bars.map((b) => (
          <Bar key={b.key} dataKey={b.key} name={b.name} fill={b.color ?? C.best} isAnimationActive={false} />
        ))}
      </BarChart>
    </ChartFrame>
  );
}

/** Keep at most `max` evenly spaced points (charts don't need 10,000 points). */
export function downsample<T>(xs: T[], max = 200): T[] {
  if (xs.length <= max) return xs;
  const step = (xs.length - 1) / (max - 1);
  return Array.from({ length: max }, (_, i) => xs[Math.round(i * step)]);
}
