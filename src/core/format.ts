/** Display formatting for probabilities and expected values. */

export type OddsFormat = 'percent' | 'oneIn' | 'against';

const intFmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

/**
 * Probability as a percentage. Values ≥ 1% get `decimals` places (default 2);
 * smaller values get 3 significant figures, so 0.000154% and 0.0240% read naturally.
 */
export function formatPercent(p: number, decimals?: number): string {
  if (!Number.isFinite(p)) return '—';
  const pct = p * 100;
  if (decimals !== undefined) return `${pct.toFixed(decimals)}%`;
  if (pct === 0) return '0%';
  if (Math.abs(pct) >= 1) return `${pct.toFixed(2)}%`;
  return `${pct.toPrecision(3)}%`;
}

function oneInValue(p: number): number {
  const n = 1 / p;
  // Keep one decimal for small N ("1 in 2.9"), round for large N ("1 in 4,165").
  return n < 10 ? Math.round(n * 10) / 10 : Math.round(n);
}

/** "1 in 4,165". */
export function formatOneIn(p: number): string {
  if (!(p > 0)) return 'never';
  if (p >= 1) return 'certain';
  const n = oneInValue(p);
  return `1 in ${n < 10 ? n.toFixed(1).replace(/\.0$/, '') : intFmt.format(n)}`;
}

/** Odds against: "4,164 : 1". */
export function formatOddsAgainst(p: number): string {
  if (!(p > 0)) return 'never';
  if (p >= 1) return 'certain';
  const against = (1 - p) / p;
  if (against < 1) return `1 : ${(p / (1 - p)).toFixed(2).replace(/\.?0+$/, '')} (odds on)`;
  const shown =
    against < 10 ? (Math.round(against * 100) / 100).toString() : intFmt.format(Math.round(against));
  return `${shown} : 1`;
}

export function formatProbability(p: number, format: OddsFormat): string {
  switch (format) {
    case 'oneIn':
      return formatOneIn(p);
    case 'against':
      return formatOddsAgainst(p);
    default:
      return formatPercent(p);
  }
}

/** EV in betting units: "−0.012 units per hand". Uses a true minus sign. */
export function formatEV(ev: number, unitLabel = 'units per hand', decimals = 3): string {
  const sign = ev > 0 ? '+' : ev < 0 ? '−' : '';
  return `${sign}${Math.abs(ev).toFixed(decimals)} ${unitLabel}`.trim();
}

/** EV as money per $100 wagered: "−$1.06 per $100 wagered". */
export function formatEVPer100(ev: number): string {
  const v = ev * 100;
  const sign = v > 0 ? '+' : v < 0 ? '−' : '';
  return `${sign}$${Math.abs(v).toFixed(2)} per $100 wagered`;
}

export function formatSigned(x: number, decimals = 3): string {
  const sign = x > 0 ? '+' : x < 0 ? '−' : '';
  return `${sign}${Math.abs(x).toFixed(decimals)}`;
}

export function formatInt(n: number | bigint): string {
  return intFmt.format(n);
}

export function formatChips(n: number): string {
  const sign = n < 0 ? '−' : '';
  return `${sign}${intFmt.format(Math.abs(Math.round(n)))}`;
}

/** "±0.10%" for a CI half-width on a proportion. */
export function formatPlusMinusPercent(halfWidth: number): string {
  return `±${formatPercent(halfWidth, halfWidth * 100 >= 0.1 ? 2 : 3)}`;
}
