import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { cardFromIndex, cardName } from '../../../core/cards';
import { formatPercent, formatSigned } from '../../../core/format';
import { deriveSeed, formatSeed, mulberry32, type Rng } from '../../../core/rng';
import { Hand, PlayingCard } from '../../../components/PlayingCard';
import { StatCard } from '../../../components/ui';
import type { TableEvent } from '../../../features/campaign/types';
import type { DecisionLog } from '../../../features/trainer/types';
import { announce } from '../../../store/announce';
import { setSeed } from '../../../store/diagnostics';
import { EMPTY_PRACTICE, useApp } from '../../../store/appStore';
import { useDealDelay } from '../../../store/hooks';
import { playSound, playTone } from '../../../store/sound';
import { BetChips, FeltPrint } from '../../../components/club/TablePieces';
import {
  BOT_PROFILES,
  PROFILE_BY_ID,
  botAct,
  describeAggression,
  describeProfile,
  equityVsRanges,
  preflopEquity,
} from '../bots';
import { callEV, requiredEquity } from '../probability';
import { classOf, OPENING_RANGES, parseRange } from '../ranges';
import { act, legal, newHand, positionOf, potSize, type ActionType, type HandState } from '../table';
import { emitDecision } from '../../../store/sessionLog';

export interface PokerSummary {
  hands: number;
  start: number;
  end: number;
  decisions: DecisionLog[];
}

interface ReviewItem {
  street: string;
  action: string;
  text: string;
  correct: boolean | null;
}

const RANGES: Record<string, Set<string>> = Object.fromEntries(
  Object.entries(OPENING_RANGES).map(([k, v]) => [k, new Set(v.range ? parseRange(v.range) : [])]),
);

/**
 * Grade a hero decision. Unopened preflop pots are graded against the simplified opening range
 * for the seat. Any spot facing a bet is graded by pot odds against equity versus the ranges the
 * opponents represent (rebuilt from their actions with the rules they play by); equity versus
 * random hands is reported alongside for comparison.
 */
export function gradePokerDecision(s: HandState, heroIdx: number, type: ActionType, rng: Rng) {
  const me = s.seats[heroIdx];
  const L = legal(s);
  const pot = potSize(s);
  const opp = s.seats.filter((x, i) => i !== heroIdx && !x.folded).length;
  const bbUnits = (x: number) => x / s.bb;
  if (s.street === 'preflop' && !s.preflopRaised) {
    if (L.canCheck) return null; // big blind option: checking is free, nothing to grade
    const pos = positionOf(heroIdx, s.button, s.seats.length);
    const cls = classOf(me.hole[0], me.hole[1]).label;
    const inRange = (RANGES[pos === 'BB' ? 'SB' : pos] ?? RANGES.BTN).has(cls);
    const best = inRange ? 'raise' : 'fold';
    const choice = type === 'raise' || type === 'bet' ? 'raise' : type === 'fold' ? 'fold' : 'call';
    const correct = choice === best;
    return {
      log: { spot: `preflop-open:${pos}`, choice, bestChoice: best, evLoss: 0, correct },
      text: `${cls} from ${pos}: ${inRange ? 'in' : 'outside'} the simplified opening range, so ${best === 'raise' ? 'raise' : 'fold'}${choice === 'call' ? '. Just calling (limping) is not in the plan' : ''}.`,
      equity: preflopEquity(me.hole, opp),
      vsRandom: null as number | null,
      need: null as number | null,
    };
  }
  if (L.toCall <= 0) return null;
  const { vsRanges: eq, vsRandom } = equityVsRanges(s, heroIdx, 4000, rng);
  const live = s.seats.map((x, i) => (i !== heroIdx && !x.folded ? i : -1)).filter((i) => i >= 0);
  const who =
    live.length === 1
      ? `${s.seats[live[0]].name}'s range`
      : `the ranges of ${live.map((i) => s.seats[i].name).join(', ')}`;
  const why = live.map((i) => describeAggression(s, i)).filter(Boolean);
  const need = requiredEquity(pot, L.toCall);
  const ev = callEV(eq, pot, L.toCall);
  const best = ev >= 0 ? 'call' : 'fold';
  const choice = type === 'fold' ? 'fold' : 'call';
  const correct = choice === best;
  return {
    log: {
      spot: `${s.street}:facing-bet`,
      choice,
      bestChoice: best,
      evLoss: correct ? 0 : bbUnits(Math.abs(ev)),
      correct,
    },
    text: `${why.length ? `${why.join(' ')} ` : ''}Equity ${formatPercent(eq, 0)} against ${who} (${formatPercent(vsRandom, 0)} against random hands); you needed ${formatPercent(need, 0)} to call ${L.toCall} into ${pot}. EV of calling ${formatSigned(bbUnits(ev), 1)} BB, so ${best}.`,
    equity: eq,
    vsRandom,
    need,
  };
}

export interface PokerTableProps {
  seed: number;
  players: 2 | 6;
  startStack?: number;
  sb?: number;
  bb?: number;
  hands?: number;
  overlay?: boolean;
  profiles?: string[];
  events?: TableEvent[];
  recordPractice?: boolean;
  /** Give the hero a fresh stack after busting (campaign tables: stars must not depend on luck). */
  rebuy?: boolean;
  onDecision?: (d: DecisionLog) => void;
  onFinish?: (s: PokerSummary) => void;
}

export function PokerTable({
  seed,
  players,
  startStack = 200,
  sb = 1,
  bb = 2,
  hands: handLimit,
  overlay = true,
  profiles,
  events = [],
  recordPractice,
  rebuy,
  onDecision,
  onFinish,
}: PokerTableProps) {
  const profileIds = useMemo(
    () => profiles ?? (players === 2 ? ['shark'] : ['rock', 'maniac', 'station', 'shark', 'rock']),
    [profiles, players],
  );
  const [table, setTable] = useState(() => [
    { name: 'You', stack: startStack, isHero: true, profileId: undefined as string | undefined },
    ...profileIds.slice(0, players - 1).map((id, i, arr) => {
      const base = PROFILE_BY_ID[id]?.name ?? 'Bot';
      const nth = arr.slice(0, i).filter((x) => x === id).length;
      return {
        name: nth ? `${base} ${['II', 'III', 'IV', 'V'][nth - 1]}` : base,
        stack: startStack,
        isHero: false,
        profileId: id,
      };
    }),
  ]);
  const [button, setButton] = useState(players === 2 ? 0 : players - 1);
  const [hand, setHand] = useState<HandState | null>(null);
  const [n, setN] = useState(0);
  const [phase, setPhase] = useState<'idle' | 'playing' | 'over' | 'done'>('idle');
  const [review, setReview] = useState<ReviewItem[]>([]);
  const [size, setSize] = useState(1); // index into sizes
  const decisions = useRef<DecisionLog[]>([]);
  const started = useRef(performance.now());
  const rng = useRef<Rng>(mulberry32(seed));
  const dealDelay = useDealDelay();
  const updateProgress = useApp((s) => s.updateProgress);
  const sound = useApp((s) => s.settings.sound);
  const [stats, setStats] = useState({ decisions: 0, correct: 0, cost: 0 });
  const heroStart = useRef(startStack);
  const activeEvents = events.filter((e) => e.at === n);
  useEffect(() => setSeed(`poker session #${formatSeed(seed)}, hand ${n + 1}`), [seed, n]);

  const start = useCallback(() => {
    if (phase === 'playing') return;
    const seats = table.map((p) => (p.isHero || p.stack >= bb ? p : { ...p, stack: startStack }));
    const btn = (button + 1) % seats.length;
    const h = newHand(seats, btn, sb, bb, mulberry32(deriveSeed(seed, n)));
    rng.current = mulberry32(deriveSeed(seed ^ 0x5bd1e995, n));
    setButton(btn);
    if (sound) playSound('flick');
    setHand(h);
    setReview([]);
    setPhase(h.street === 'done' ? 'over' : 'playing');
    started.current = performance.now();
    announce(
      `New hand. You hold ${h.seats[0].hole.map((c) => cardName(cardFromIndex(c))).join(' and ')}. You are ${positionOf(0, btn, seats.length)}.`,
    );
  }, [phase, table, button, sb, bb, seed, n, startStack, sound]);

  const rebuys = useRef(0);
  const endHand = useCallback(
    (h: HandState) => {
      const hero = h.seats[0];
      const busted = hero.stack < bb;
      if (busted && rebuy) rebuys.current++;
      setTable((t) =>
        t.map((p, i) => ({ ...p, stack: i === 0 && busted && rebuy ? startStack : h.seats[i].stack })),
      );
      const done = n + 1;
      setN(done);
      const win = h.result?.winners.find((w) => w.seat === 0);
      announce(
        `${win ? `You win ${win.amount}.` : `${h.result?.winners.map((w) => `${h.seats[w.seat].name} wins ${w.amount}`).join(', ')}.`}${busted && rebuy ? ' You are out of chips and rebuy for a fresh stack.' : ''}`,
      );
      if ((handLimit && done >= handLimit) || (busted && !rebuy)) {
        setPhase('done');
        onFinish?.({
          hands: done,
          start: heroStart.current * (1 + rebuys.current),
          end: hero.stack,
          decisions: decisions.current,
        });
      } else setPhase('over');
    },
    [n, handLimit, bb, onFinish, rebuy, startStack],
  );

  const heroAct = useCallback(
    (type: ActionType, to?: number) => {
      if (!hand || phase !== 'playing' || hand.toAct !== 0) return;
      const L = legal(hand);
      if (type === 'check' && !L.canCheck) return;
      if ((type === 'bet' || type === 'raise') && !L.canRaise) return;
      const g = gradePokerDecision(hand, 0, type, rng.current);
      if (g) {
        const log: DecisionLog = { ...g.log, timeMs: performance.now() - started.current };
        decisions.current.push(log);
        emitDecision(onDecision, log);
        setStats((s) => ({
          decisions: s.decisions + 1,
          correct: s.correct + (log.correct ? 1 : 0),
          cost: s.cost + log.evLoss,
        }));
        setReview((r) => [...r, { street: hand.street, action: type, text: g.text, correct: !!log.correct }]);
        if (sound) playTone(!!log.correct);
        if (recordPractice)
          updateProgress((p) => {
            const cur = p.practice.poker ?? EMPTY_PRACTICE;
            return {
              ...p,
              practice: {
                ...p.practice,
                poker: {
                  ...cur,
                  decisions: cur.decisions + 1,
                  correct: cur.correct + (log.correct ? 1 : 0),
                  mistakeCost: cur.mistakeCost + log.evLoss,
                },
              },
            };
          });
      } else
        setReview((r) => [...r, { street: hand.street, action: type, text: 'Not graded.', correct: null }]);
      const next = act(hand, type, to);
      if (sound && (type === 'call' || type === 'bet' || type === 'raise')) playSound('clack');
      setHand(next);
      started.current = performance.now();
      if (next.street === 'done') endHand(next);
    },
    [hand, phase, onDecision, sound, recordPractice, updateProgress, endHand],
  );

  // Bots act one at a time with a short delay.
  useEffect(() => {
    if (!hand || phase !== 'playing' || hand.street === 'done' || hand.toAct === 0) return;
    const t = setTimeout(
      () => {
        const next = botAct(hand, rng.current);
        setHand(next);
        const last = next.log[next.log.length - 1];
        announce(last);
        if (next.street === 'done') endHand(next);
        else if (next.toAct === 0) started.current = performance.now();
      },
      Math.max(150, dealDelay),
    );
    return () => clearTimeout(t);
  }, [hand, phase, dealDelay, endHand]);

  const L = hand && phase === 'playing' && hand.toAct === 0 ? legal(hand) : null;
  const pot = hand ? potSize(hand) : 0;
  const sizes = useMemo(() => {
    if (!hand || !L) return [];
    const base = pot + L.toCall;
    const mk = (label: string, to: number) => ({
      label,
      to: Math.max(L.minTo, Math.min(L.maxTo, Math.round(to))),
    });
    const cb = hand.currentBet;
    return [
      mk('Min', L.minTo),
      mk('½ pot', cb + base * 0.5),
      mk('¾ pot', cb + base * 0.75),
      mk('Pot', cb + base),
      mk('All-in', L.maxTo),
    ].filter((x, i, arr) => arr.findIndex((y) => y.to === x.to) === i);
  }, [hand, L, pot]);

  // Keyed on the hand state only (not the per-render `L`), so choosing a bet size doesn't recompute.
  const heroToAct = !!hand && phase === 'playing' && hand.toAct === 0;
  const overlayInfo = useMemo(() => {
    if (!overlay || !hand || !heroToAct) return null;
    const toCall = legal(hand).toCall;
    const potNow = potSize(hand);
    const { vsRanges: eq, vsRandom } = equityVsRanges(
      hand,
      0,
      1500,
      mulberry32(hand.actions.length * 7919 + hand.seats[0].hole[0]),
    );
    const need = toCall > 0 ? requiredEquity(potNow, toCall) : 0;
    return { eq, vsRandom, need, ev: toCall > 0 ? callEV(eq, potNow, toCall) / hand.bb : null };
  }, [overlay, hand, heroToAct]);

  // Keyboard: F fold, C check/call, R bet/raise, 1–5 choose size, Enter/N next hand.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if ((phase === 'idle' || phase === 'over') && (k === 'n' || k === 'enter')) {
        if (k === 'enter' && document.activeElement instanceof HTMLButtonElement) return;
        e.preventDefault();
        start();
        return;
      }
      if (!L) return;
      if (k === 'f') heroAct('fold');
      else if (k === 'c') heroAct(L.canCheck ? 'check' : 'call');
      else if (k === 'r' && L.canRaise && sizes[size])
        heroAct(hand!.currentBet === 0 ? 'bet' : 'raise', sizes[size].to);
      else if (/^[1-5]$/.test(k) && sizes[Number(k) - 1]) setSize(Number(k) - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, L, heroAct, sizes, size, hand, start]);

  // Practice: record hands and net chips when each hand ends.
  const lastRecorded = useRef(-1);
  useEffect(() => {
    if (!recordPractice || !hand || hand.street !== 'done' || lastRecorded.current === n) return;
    lastRecorded.current = n;
    const net = (hand.result?.winners.find((w) => w.seat === 0)?.amount ?? 0) - hand.seats[0].total;
    updateProgress((p) => {
      const cur = p.practice.poker ?? EMPTY_PRACTICE;
      return {
        ...p,
        practice: { ...p.practice, poker: { ...cur, hands: cur.hands + 1, net: cur.net + net } },
      };
    });
  }, [hand, n, recordPractice, updateProgress]);

  const hero = table[0];
  const heroSeat = hand?.seats[0];
  const showAll = hand?.street === 'done' && hand.result?.showdown;
  const sizeIdx = Math.min(size, Math.max(0, sizes.length - 1));

  return (
    <div className="space-y-4" data-testid="poker-table" data-world="poker">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatCard
          label="Your stack"
          value={heroSeat && phase === 'playing' ? heroSeat.stack : hero.stack}
          sub={`${(hero.stack / bb).toFixed(0)} BB · started ${startStack}`}
        />
        <StatCard
          label={handLimit ? 'Hand' : 'Hands'}
          value={handLimit ? `${Math.min(n + (phase === 'playing' ? 1 : 0), handLimit)} / ${handLimit}` : n}
        />
        <StatCard
          label="Graded decisions"
          value={stats.decisions ? `${Math.round((stats.correct / stats.decisions) * 100)}%` : '—'}
          sub={`${stats.decisions} graded`}
        />
        <StatCard label="Mistake cost" value={`${stats.cost.toFixed(1)} BB`} sub="From pot-odds mistakes" />
      </div>

      {activeEvents.length > 0 && phase !== 'playing' && (
        <div role="status" className="space-y-2">
          {activeEvents.map((e, i) => (
            <p key={i} className="rounded-xl border border-accent/60 bg-surface p-3 text-sm">
              <strong>{e.kind === 'advice' ? e.speaker : 'Dealer'}:</strong> “{e.text}”
            </p>
          ))}
        </div>
      )}

      <div className="felt space-y-4 p-3 sm:p-5">
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3" aria-label="Opponents">
          {table.slice(1).map((p, k) => {
            const i = k + 1;
            const s = hand?.seats[i];
            const prof = PROFILE_BY_ID[p.profileId ?? ''];
            const pos = hand ? positionOf(i, hand.button, table.length) : '';
            return (
              <li
                key={i}
                className={`felt-hud p-2 text-sm ${hand?.toAct === i && phase === 'playing' ? 'ring-2 ring-accent' : ''} ${s?.folded ? 'opacity-50' : ''}`}
              >
                <div className="flex items-center justify-between gap-1">
                  <strong>{p.name}</strong>
                  <span className="text-xs opacity-80">{pos}</span>
                </div>
                <div className="text-[11px] leading-tight opacity-80">{prof?.style}</div>
                <div className="num mt-1 flex items-center justify-between">
                  <span>{s ? s.stack : p.stack}</span>
                  {s && s.bet > 0 && (
                    <span className="rounded bg-accent/80 px-1.5 text-xs font-bold text-bg">bet {s.bet}</span>
                  )}
                  {s?.folded && <span className="text-xs">folded</span>}
                  {s?.allIn && <span className="text-xs font-bold">all-in</span>}
                </div>
                {s && !s.folded && (
                  <div className="mt-1 flex gap-1">
                    {s.hole.map((c, j) => (
                      <PlayingCard key={j} card={cardFromIndex(c)} faceDown={!showAll} size="xs" />
                    ))}
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        <FeltPrint lines={[`NO-LIMIT TEXAS HOLD'EM · BLINDS ${sb} / ${bb}`]} />
        <div className="flex flex-wrap items-center justify-center gap-4 rounded-2xl bg-black/15 p-3">
          <div className="flex min-h-[3.5rem] gap-1.5" aria-label="Board">
            {hand && hand.board.length > 0 ? (
              hand.board.map((c, i) => <PlayingCard key={i} card={cardFromIndex(c)} size="sm" dealt />)
            ) : (
              <span className="self-center text-sm opacity-70">No board yet</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {/* At the end of a hand the pot slides toward whoever won it: the same motion for a win or a loss. */}
            <span
              className={
                hand?.result && phase !== 'playing'
                  ? hand.result.winners.some((w) => w.seat === 0)
                    ? 'anim-pot-down'
                    : 'anim-pot-up'
                  : ''
              }
            >
              <BetChips amount={pot} />
            </span>
            <div className="num text-lg font-bold">Pot {pot}</div>
          </div>
          {hand && (
            <span className="num text-xs opacity-70">
              Hand #{formatSeed(deriveSeed(seed, Math.max(0, n - (phase === 'playing' ? 0 : 1))))}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-end justify-between gap-3">
          {heroSeat ? (
            <Hand
              label={`You · ${hand ? positionOf(0, hand.button, table.length) : ''}${heroSeat.bet ? ` · bet ${heroSeat.bet}` : ''}${heroSeat.folded ? ' · folded' : ''}`}
              cards={heroSeat.hole.map(cardFromIndex)}
            />
          ) : (
            <p className="text-sm opacity-80">
              Blinds {sb}/{bb}. Press Deal to start.
            </p>
          )}
          {overlayInfo && (
            <div className="felt-hud num p-2 text-xs">
              <div>
                Equity vs their ranges: <strong>{formatPercent(overlayInfo.eq, 0)}</strong>
              </div>
              <div className="opacity-80">vs random hands: {formatPercent(overlayInfo.vsRandom, 0)}</div>
              {L && L.toCall > 0 && (
                <>
                  <div>
                    Pot odds: need <strong>{formatPercent(overlayInfo.need, 0)}</strong>
                  </div>
                  <div>
                    EV of call: <strong>{formatSigned(overlayInfo.ev ?? 0, 1)} BB</strong>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {L && hand && (
          <div className="space-y-2">
            <div role="group" aria-label="Your action" className="flex flex-wrap gap-2">
              <button type="button" className="btn felt-action" onClick={() => heroAct('fold')}>
                Fold <kbd className="text-xs opacity-70">F</kbd>
              </button>
              <button
                type="button"
                className="btn felt-action"
                onClick={() => heroAct(L.canCheck ? 'check' : 'call')}
              >
                {L.canCheck ? 'Check' : `Call ${L.toCall}`} <kbd className="text-xs opacity-70">C</kbd>
              </button>
              {L.canRaise && sizes[sizeIdx] && (
                <button
                  type="button"
                  className="btn felt-action !border-accent"
                  onClick={() => heroAct(hand.currentBet === 0 ? 'bet' : 'raise', sizes[sizeIdx].to)}
                >
                  {hand.currentBet === 0 ? 'Bet' : 'Raise to'} {sizes[sizeIdx].to}{' '}
                  <kbd className="text-xs opacity-70">R</kbd>
                </button>
              )}
            </div>
            {L.canRaise && (
              <div role="radiogroup" aria-label="Bet size" className="flex flex-wrap gap-1">
                {sizes.map((z, i) => (
                  <button
                    key={z.label}
                    type="button"
                    role="radio"
                    aria-checked={i === sizeIdx}
                    onClick={() => setSize(i)}
                    className={`rounded-md px-2 py-1 text-xs font-semibold ${i === sizeIdx ? 'bg-accent text-bg' : 'bg-black/25 text-feltInk'}`}
                  >
                    {z.label} ({z.to}) <kbd className="opacity-70">{i + 1}</kbd>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        {hand && hand.toAct !== 0 && phase === 'playing' && (
          <p className="text-sm opacity-80">Waiting for {hand.seats[hand.toAct].name}…</p>
        )}
      </div>

      {hand?.result && phase !== 'playing' && (
        <p className="font-semibold" role="status">
          {hand.result.winners
            .map(
              (w) =>
                `${hand.seats[w.seat].name} win${w.seat === 0 ? '' : 's'} ${w.amount}${hand.result!.showdown ? ` with ${w.hand.toLowerCase()}` : ''}`,
            )
            .join(' · ')}
        </p>
      )}

      {review.length > 0 && (
        <section aria-label="Hand review" className="card space-y-1 text-sm">
          <h3 className="font-bold">Your decisions this hand</h3>
          {review.map((r, i) => (
            <p
              key={i}
              className={`border-l-4 pl-2 ${r.correct === null ? 'border-border text-muted' : r.correct ? 'border-best' : 'border-mistake'}`}
            >
              <strong className="capitalize">{r.street}:</strong> {r.action}.{' '}
              {r.correct === null ? '' : r.correct ? '✓ ' : '✗ '}
              {r.text}
            </p>
          ))}
        </section>
      )}

      {phase !== 'playing' && phase !== 'done' && (
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn-primary" onClick={start} autoFocus={n > 0}>
            {n === 0 ? 'Deal' : 'Next hand'} <kbd className="text-xs opacity-70">N</kbd>
          </button>
          {onFinish && n > 0 && (
            <button
              type="button"
              className="btn-ghost"
              onClick={() => (
                setPhase('done'),
                onFinish({
                  hands: n,
                  start: heroStart.current,
                  end: table[0].stack,
                  decisions: decisions.current,
                })
              )}
            >
              Leave the table
            </button>
          )}
        </div>
      )}
      <details className="text-sm">
        <summary className="cursor-pointer text-muted">Hand log</summary>
        <ol className="mt-1 list-decimal pl-6 text-muted">
          {hand?.log.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ol>
      </details>
      <p className="text-xs text-muted">
        Keys: <kbd>F</kbd> fold · <kbd>C</kbd> check/call · <kbd>R</kbd> bet/raise · <kbd>1</kbd>–<kbd>5</kbd>{' '}
        size · <kbd>N</kbd> next hand.
      </p>
      <details className="text-sm" data-testid="bot-ranges">
        <summary className="cursor-pointer text-muted">
          How the opponents play (the ranges you are graded against)
        </summary>
        <p className="mt-1 text-muted">
          Each opponent follows fixed rules. When one bets, your call is graded against the hands its rules
          bet with, not against random hands: a bet usually means a stronger hand. The “vs random hands”
          number is shown for comparison.
        </p>
        <ul className="mt-1 space-y-2">
          {BOT_PROFILES.filter((b) => profileIds.includes(b.id)).map((b) => (
            <li key={b.id}>
              <strong>
                {b.name} ({b.style.split(':')[0]})
              </strong>
              <ul className="list-disc pl-6 text-muted">
                {describeProfile(b).map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
