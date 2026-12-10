/**
 * "What to expect" bankroll simulation: many independent sessions of flat bets drawn from a
 * per-unit payoff distribution. Returns percentile bands for a fan chart plus summary odds.
 */
import { mulberry32 } from '../../core/rng';
import { expectedValue, percentileSorted } from '../../core/stats';

export interface PayoffOutcome {
  p: number;
  /** Net result per unit bet (e.g. +0.95, −1, 0). */
  value: number;
}

export interface BankrollParams {
  outcomes: PayoffOutcome[];
  bet: number;
  rounds: number;
  paths: number;
  start: number;
  seed: number;
  /** Stop betting once the bankroll can't cover a bet (default true). */
  stopWhenBroke?: boolean;
  checkpoints?: number;
  samplePaths?: number;
}

export interface Band {
  x: number;
  p5: number;
  p25: number;
  p50: number;
  p75: number;
  p95: number;
  mean: number;
}

export interface BankrollResult {
  bands: Band[];
  samples: number[][];
  finals: number[];
  pAhead: number;
  pEven: number;
  pBroke: number;
  meanFinal: number;
  /** EV per unit bet. */
  ev: number;
  /** House edge per unit (−EV). */
  edge: number;
  /** Analytic expected loss = bet × rounds × edge (ignores stopping when broke). */
  expectedLoss: number;
  paths: number;
  rounds: number;
}

export function simulateBankroll(
  params: BankrollParams,
  onProgress?: (d: number, t: number) => void,
): BankrollResult {
  const { outcomes, bet, rounds, paths, start, seed } = params;
  const stopWhenBroke = params.stopWhenBroke ?? true;
  const nCheck = Math.max(2, Math.min(params.checkpoints ?? 60, rounds + 1));
  const nSamples = Math.min(params.samplePaths ?? 12, paths);
  const total = outcomes.reduce((s, o) => s + o.p, 0);
  const cum: number[] = [];
  let acc = 0;
  for (const o of outcomes) {
    acc += o.p / total;
    cum.push(acc);
  }
  const values = outcomes.map((o) => o.value * bet);
  const checkAt = Array.from({ length: nCheck }, (_, i) => Math.round((i * rounds) / (nCheck - 1)));
  const atCheck: Float64Array[] = checkAt.map(() => new Float64Array(paths));
  const samples: number[][] = Array.from({ length: nSamples }, () => []);
  const finals = new Float64Array(paths);
  let broke = 0;
  const rng = mulberry32(seed);

  for (let p = 0; p < paths; p++) {
    let bank = start;
    let ci = 0;
    let isBroke = false;
    for (let r = 0; r <= rounds; r++) {
      if (r === checkAt[ci]) {
        atCheck[ci][p] = bank;
        if (p < nSamples) samples[p].push(bank);
        ci++;
      }
      if (r === rounds) break;
      if (stopWhenBroke && bank < bet) {
        isBroke = true;
        continue;
      }
      const u = rng();
      let k = 0;
      while (k < cum.length - 1 && u >= cum[k]) k++;
      bank += values[k];
    }
    if (stopWhenBroke && bank < bet) isBroke = true;
    if (isBroke) broke++;
    finals[p] = bank;
    if (onProgress && p % Math.max(1, Math.floor(paths / 100)) === 0) onProgress(p, paths);
  }

  const bands: Band[] = checkAt.map((x, i) => {
    const sorted = Array.from(atCheck[i]).sort((a, b) => a - b);
    let s = 0;
    for (const v of sorted) s += v;
    return {
      x,
      p5: percentileSorted(sorted, 0.05),
      p25: percentileSorted(sorted, 0.25),
      p50: percentileSorted(sorted, 0.5),
      p75: percentileSorted(sorted, 0.75),
      p95: percentileSorted(sorted, 0.95),
      mean: s / sorted.length,
    };
  });
  const sortedFinals = Array.from(finals).sort((a, b) => a - b);
  const ev = expectedValue(outcomes.map((o) => ({ p: o.p / total, value: o.value })));
  return {
    bands,
    samples,
    finals: sortedFinals,
    pAhead: sortedFinals.filter((f) => f > start).length / paths,
    pEven: sortedFinals.filter((f) => f === start).length / paths,
    pBroke: broke / paths,
    meanFinal: sortedFinals.reduce((a, b) => a + b, 0) / paths,
    ev,
    edge: -ev,
    expectedLoss: bet * rounds * -ev,
    paths,
    rounds,
  };
}
