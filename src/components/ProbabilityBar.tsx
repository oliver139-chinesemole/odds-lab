import type { ReactNode } from 'react';
import { formatOddsAgainst, formatOneIn, formatPercent, formatPlusMinusPercent } from '../core/format';
import type { Interval } from '../core/stats';
import { useSettings } from '../store/hooks';
import { MathPanel, type Derivation } from './MathPanel';
import { useCountUp } from './pages/CountUp';

/**
 * The one way probabilities are shown: a bar, the percentage, and "1 in N" (or odds against,
 * per settings). Simulated values pass `ci` and show "±" and the sample size.
 */
export function ProbabilityBar({
  label,
  p,
  ci,
  tone = 'neutral',
  derivation,
  detail,
  max = 1,
}: {
  label: ReactNode;
  p: number;
  ci?: Interval;
  tone?: 'neutral' | 'best' | 'mistake' | 'accent';
  derivation?: Derivation;
  detail?: ReactNode;
  /** Scale the bar so `max` fills it (useful when every value is small). */
  max?: number;
}) {
  const { oddsFormat } = useSettings();
  // Glides to new values inside a <CountUpProvider> (the Explorer); exact everywhere else.
  const shown = useCountUp(p);
  const secondary = oddsFormat === 'against' ? formatOddsAgainst(shown) : formatOneIn(shown);
  const width = Math.max(0, Math.min(1, shown / max)) * 100;
  const color =
    tone === 'best'
      ? 'bg-best'
      : tone === 'mistake'
        ? 'bg-mistake'
        : tone === 'accent'
          ? 'bg-accent'
          : 'bg-ink/70';
  return (
    <div className="py-1.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="font-medium">{label}</span>
        <span className="num text-right">
          <strong>{formatPercent(shown)}</strong>
          {ci && <span className="text-muted"> {formatPlusMinusPercent(ci.halfWidth)}</span>}
          <span className="text-muted">
            {' '}
            · {oddsFormat === 'oneIn' ? <strong>{secondary}</strong> : secondary}
          </span>
        </span>
      </div>
      <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-surface2" role="presentation">
        <div
          className={`bar-fill h-full rounded-full ${color}`}
          style={{ width: `${width}%`, minWidth: p > 0 ? 2 : 0 }}
        />
      </div>
      {ci && (
        <p className="num mt-0.5 text-xs text-muted">
          Simulated: {ci.n.toLocaleString()} trials, 95% CI {formatPercent(ci.low)}–{formatPercent(ci.high)}
        </p>
      )}
      {detail && <div className="mt-0.5 text-xs text-muted">{detail}</div>}
      {derivation && <MathPanel derivation={derivation} />}
    </div>
  );
}
