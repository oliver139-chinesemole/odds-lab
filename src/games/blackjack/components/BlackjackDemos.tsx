import { useMemo, useState } from 'react';
import { newShoe, drawFromShoe, type Card, type Rank } from '../../../core/cards';
import { formatInt, formatSigned } from '../../../core/format';
import { formatSeed, mulberry32, randomSeed } from '../../../core/rng';
import { meanInterval95 } from '../../../core/stats';
import { C, SimpleBars } from '../../../components/charts';
import { Hand, PlayingCard } from '../../../components/PlayingCard';
import { ProbabilityBar } from '../../../components/ProbabilityBar';
import { ProgressBar, Segmented } from '../../../components/ui';
import { useSettings } from '../../../store/hooks';
import { announce } from '../../../store/announce';
import { useTask } from '../../../workers/runTask';
import { ACTION_LABEL, cardValue, dealerShouldHit, describeHand, handValue, type Action } from '../engine';
import { dealerTable, DEALER_LABELS, DBUST, insuranceEV } from '../probability';
import { DEFAULT_RULES } from '../rules';
import { cellFor, chooseAction } from '../strategy';
import { useStrategy } from '../strategyClient';

const UPS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 1];
const upName = (v: number) => (v === 1 ? 'A' : String(v));

interface Frame {
  player: Card[];
  dealer: Card[];
  hole: boolean;
  text: string;
}

/** A full round played with basic strategy, narrated step by step. */
export function GuidedRoundDemo() {
  const rules = useSettings().bjRules;
  const table = useStrategy(rules);
  const [seed, setSeed] = useState(0x0b1ac0de);
  const [step, setStep] = useState(0);
  const frames = useMemo<Frame[]>(() => {
    if (!table) return [];
    let shoe = newShoe(rules.decks, mulberry32(seed));
    const draw = () => {
      const [c, s] = drawFromShoe(shoe);
      shoe = s;
      return c;
    };
    const p = [draw()];
    const d = [draw()];
    p.push(draw());
    d.push(draw());
    const out: Frame[] = [
      {
        player: p.slice(),
        dealer: d.slice(),
        hole: true,
        text: `You get ${describeHand(p)}. The dealer shows ${upName(cardValue(d[0]))}, with one card face down.`,
      },
    ];
    const pv = handValue(p);
    const dealerBJ = handValue(d).total === 21;
    if (pv.total === 21) {
      out.push({
        player: p.slice(),
        dealer: d.slice(),
        hole: false,
        text: dealerBJ
          ? 'You both have blackjack: push.'
          : `Blackjack! It pays ${rules.blackjackPays === 1.5 ? '3 to 2' : '6 to 5'}.`,
      });
      return out;
    }
    if (dealerBJ && rules.dealerPeeks && [1, 10].includes(cardValue(d[0]))) {
      out.push({
        player: p.slice(),
        dealer: d.slice(),
        hole: false,
        text: 'The dealer peeks and has blackjack. The round ends; you lose your bet.',
      });
      return out;
    }
    const up = cardValue(d[0]);
    for (let guard = 0; guard < 8; guard++) {
      const v = handValue(p);
      if (v.total >= 21) break;
      const legal: Action[] = p.length === 2 ? ['hit', 'stand', 'double'] : ['hit', 'stand'];
      const { cell } = cellFor(table, p.map(cardValue), up, false);
      const a = chooseAction(cell, legal);
      if (a === 'stand') {
        out.push({
          player: p.slice(),
          dealer: d.slice(),
          hole: true,
          text: `Basic strategy: stand on ${describeHand(p)} against a ${upName(up)}.`,
        });
        break;
      }
      const c = draw();
      p.push(c);
      out.push({
        player: p.slice(),
        dealer: d.slice(),
        hole: true,
        text: `Basic strategy: ${ACTION_LABEL[a].toLowerCase()} on ${describeHand(p.slice(0, -1))}. You draw and now have ${describeHand(p)}.`,
      });
      if (a === 'double') break;
    }
    const final = handValue(p);
    if (final.total > 21) {
      out.push({
        player: p.slice(),
        dealer: d.slice(),
        hole: false,
        text: 'You bust and lose, whatever the dealer has. Busting first is the house edge.',
      });
      return out;
    }
    out.push({
      player: p.slice(),
      dealer: d.slice(),
      hole: false,
      text: `The dealer turns over the hole card: ${describeHand(d)}.`,
    });
    while (dealerShouldHit(rules, d)) {
      d.push(draw());
      out.push({
        player: p.slice(),
        dealer: d.slice(),
        hole: false,
        text: `The dealer must hit: now ${describeHand(d)}.`,
      });
    }
    const dv = handValue(d);
    out.push({
      player: p.slice(),
      dealer: d.slice(),
      hole: false,
      text:
        dv.total > 21
          ? 'The dealer busts. You win.'
          : dv.total > final.total
            ? `Dealer ${dv.total} beats your ${final.total}.`
            : dv.total === final.total
              ? 'Push: your bet comes back.'
              : `Your ${final.total} beats the dealer's ${dv.total}. You win.`,
    });
    return out;
  }, [table, seed, rules]);
  if (!table) return <p className="text-muted">Computing strategy…</p>;
  const f = frames[Math.min(step, frames.length - 1)];
  return (
    <div className="space-y-3">
      <div className="felt flex flex-wrap gap-8 p-4">
        <Hand label="Dealer" cards={f.dealer} hideSecond={f.hole} />
        <Hand label={`You · ${describeHand(f.player)}`} cards={f.player} />
      </div>
      <p className="min-h-[3rem]">
        <span className="chip-label mr-2">
          Step {step + 1} / {frames.length}
        </span>
        {f.text}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="btn-secondary"
          disabled={step === 0}
          onClick={() => setStep(step - 1)}
        >
          ← Back
        </button>
        <button
          type="button"
          className="btn-primary"
          disabled={step >= frames.length - 1}
          onClick={() => {
            setStep(step + 1);
            announce(frames[step + 1].text);
          }}
        >
          Next step →
        </button>
        <button
          type="button"
          className="btn-ghost"
          onClick={() => {
            setSeed(randomSeed());
            setStep(0);
          }}
        >
          Deal a new round
        </button>
        <span className="num text-xs text-muted">Hand #{formatSeed(seed)}</span>
      </div>
    </div>
  );
}

const VALUE_CARDS: { v: number; rank: Rank }[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((v) => ({
  v,
  rank: (v === 1 ? 14 : v) as Rank,
}));

export function HandValueDemo() {
  const [cards, setCards] = useState<Card[]>([
    { rank: 14, suit: 'S' },
    { rank: 6, suit: 'H' },
  ]);
  const v = handValue(cards);
  const raw = cards.reduce((s, c) => s + cardValue(c), 0);
  return (
    <div className="space-y-3">
      <div className="felt p-4">
        <Hand label={describeHand(cards)} cards={cards} />
      </div>
      <p className="text-sm">
        {v.soft
          ? `Soft ${v.total}: one ace counts 11. If the next card would push you over 21, that ace drops to 1.`
          : cards.some((c) => c.rank === 14) && raw <= 21
            ? `Hard ${v.total}: the ace has to count 1 (as 11 it would make ${raw + 10}).`
            : v.total > 21
              ? `Bust: ${v.total}.`
              : `Hard ${v.total}.`}
      </p>
      <div role="group" aria-label="Add a card" className="flex flex-wrap gap-1">
        {VALUE_CARDS.map(({ v: val, rank }) => (
          <button
            key={val}
            type="button"
            className="btn-secondary h-11 w-11 px-0"
            disabled={v.total >= 21}
            onClick={() =>
              setCards([...cards, { rank, suit: (['S', 'H', 'D', 'C'] as const)[cards.length % 4] }])
            }
          >
            {val === 1 ? 'A' : val}
          </button>
        ))}
        <button type="button" className="btn-ghost" onClick={() => setCards([])}>
          Clear
        </button>
      </div>
    </div>
  );
}

export function DealerRulesDemo() {
  const [h17, setH17] = useState(false);
  const [seed, setSeed] = useState(randomSeed);
  const steps = useMemo(() => {
    let shoe = newShoe(6, mulberry32(seed));
    const draw = () => {
      const [c, s] = drawFromShoe(shoe);
      shoe = s;
      return c;
    };
    const d = [draw(), draw()];
    const out: { cards: Card[]; text: string }[] = [
      { cards: d.slice(), text: `Dealer has ${describeHand(d)}.` },
    ];
    while (dealerShouldHit({ ...DEFAULT_RULES, dealerHitsSoft17: h17 }, d)) {
      const v = handValue(d);
      d.push(draw());
      out.push({
        cards: d.slice(),
        text: `${v.total < 17 ? `${v.total} is below 17, so the dealer hits` : 'Soft 17 at an H17 table: the dealer hits'}. Now ${describeHand(d)}.`,
      });
    }
    const v = handValue(d);
    out.push({
      cards: d.slice(),
      text:
        v.total > 21
          ? 'Bust!'
          : v.total === 17 && v.soft
            ? 'Soft 17 at an S17 table: the dealer stands.'
            : `The dealer stands on ${v.total}.`,
    });
    return out;
  }, [seed, h17]);
  return (
    <div className="space-y-3">
      <Segmented
        label="Soft 17 rule"
        value={h17 ? 'H17' : 'S17'}
        onChange={(x) => setH17(x === 'H17')}
        options={[
          { value: 'S17', label: 'Stands (S17)' },
          { value: 'H17', label: 'Hits (H17)' },
        ]}
      />
      <ol className="space-y-2">
        {steps.map((s, i) => (
          <li key={i} className="flex flex-wrap items-center gap-3">
            <div className="flex gap-1">
              {s.cards.map((c, j) => (
                <PlayingCard key={j} card={c} size="sm" />
              ))}
            </div>
            <span className="text-sm">{s.text}</span>
          </li>
        ))}
      </ol>
      <button type="button" className="btn-secondary" onClick={() => setSeed(randomSeed())}>
        Deal the dealer another hand
      </button>
    </div>
  );
}

export function UpcardDemo() {
  const rules = useSettings().bjRules;
  const t = dealerTable(rules.decks, rules.dealerHitsSoft17);
  const [up, setUp] = useState(6);
  const data = UPS.map((u) => ({ up: upName(u), bust: t[u][DBUST] }));
  return (
    <div className="space-y-3">
      <SimpleBars
        label="Dealer bust chance by upcard"
        data={data}
        x="up"
        bars={[{ key: 'bust', name: 'Dealer busts', color: C.best }]}
        yFormat={(v) => `${Math.round(v * 100)}%`}
        height={220}
      />
      <div role="group" aria-label="Choose an upcard" className="flex flex-wrap gap-1">
        {UPS.map((u) => (
          <button
            key={u}
            type="button"
            aria-pressed={u === up}
            onClick={() => setUp(u)}
            className={`num h-10 w-10 rounded-lg font-bold ${u === up ? 'bg-best text-bg' : 'bg-surface2'}`}
          >
            {upName(u)}
          </button>
        ))}
      </div>
      <div>
        <p className="text-sm text-muted">
          How the dealer finishes with {upName(up)} showing ({rules.decks} decks,{' '}
          {rules.dealerHitsSoft17 ? 'H17' : 'S17'}):
        </p>
        {DEALER_LABELS.map((l, i) => (
          <ProbabilityBar key={l} label={l} p={t[up][i]} tone={i === DBUST ? 'best' : 'neutral'} />
        ))}
      </div>
    </div>
  );
}

export function InsuranceDemo() {
  const [decks, setDecks] = useState<1 | 6 | 8 | 'infinite'>(6);
  const [tensInHand, setTens] = useState(0);
  const known = [
    1,
    ...Array.from({ length: tensInHand }, () => 10),
    ...Array.from({ length: 2 - tensInHand }, () => 7),
  ];
  const ins = insuranceEV(decks, known);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-4">
        <Segmented
          label="Shoe"
          value={decks}
          onChange={setDecks}
          options={[
            { value: 1, label: '1 deck' },
            { value: 6, label: '6 decks' },
            { value: 8, label: '8 decks' },
            { value: 'infinite', label: 'Infinite' },
          ]}
        />
        <Segmented
          label="Tens in your hand"
          value={tensInHand}
          onChange={setTens}
          options={[
            { value: 0, label: 'None' },
            { value: 1, label: 'One' },
            { value: 2, label: 'Two' },
          ]}
        />
      </div>
      <ProbabilityBar
        label="Hole card is a ten"
        p={ins.pTen}
        detail="Insurance needs more than 33.3% to break even."
      />
      <p className="num text-lg">
        Insurance EV: <strong className="text-mistake">{formatSigned(ins.ev * 100, 2)}%</strong> of the
        insurance bet
      </p>
    </div>
  );
}

export function CountingDemo() {
  const rules = useSettings().bjRules;
  const { run, status, progress, result } = useTask('bjCount');
  const data = (result?.buckets ?? [])
    .filter((b) => b.n > 2000)
    .map((b) => {
      const ci = meanInterval95(b.sum, b.sumSq, b.n);
      return {
        tc: b.tc <= -4 ? '≤−4' : b.tc >= 6 ? '≥+6' : (b.tc > 0 ? '+' : '') + b.tc,
        ev: ci.estimate * 100,
        hw: ci.halfWidth * 100,
        n: b.n,
      };
    });
  return (
    <div className="space-y-3">
      <button
        type="button"
        className="btn-primary"
        disabled={status === 'running'}
        onClick={() => run({ rules, hands: 3_000_000, seed: randomSeed() })}
      >
        Simulate 3,000,000 hands with a Hi-Lo count
      </button>
      {status === 'running' && <ProgressBar value={progress} label="Simulation progress" />}
      {result && (
        <>
          <SimpleBars
            label="Average result by true count"
            data={data.map((d) => ({ tc: d.tc, ev: d.ev }))}
            x="tc"
            bars={[{ key: 'ev', name: 'EV per hand (%)', color: C.accent }]}
            yFormat={(v) => `${v.toFixed(1)}%`}
            height={240}
          />
          <table className="num w-full text-sm">
            <thead className="text-muted">
              <tr>
                <th scope="col" className="text-left">
                  True count
                </th>
                <th scope="col" className="text-right">
                  Hands
                </th>
                <th scope="col" className="text-right">
                  EV per hand (95% CI)
                </th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.tc} className="border-t border-border">
                  <td>{d.tc}</td>
                  <td className="text-right">{formatInt(d.n)}</td>
                  <td className="text-right">
                    {formatSigned(d.ev, 2)}% ± {d.hw.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-xs text-muted">
            Basic strategy, flat bets, {rules.decks} decks, {Math.round(rules.penetration * 100)}%
            penetration. Most hands are played at counts near zero, where the house keeps its edge.
          </p>
        </>
      )}
    </div>
  );
}

const SIGNALS = [
  { action: 'Hit', faceUp: 'Tap the table behind your cards', faceDown: 'Scratch the cards toward you' },
  {
    action: 'Stand',
    faceUp: 'Wave your hand flat over your cards',
    faceDown: 'Tuck the cards under your chips',
  },
  {
    action: 'Double',
    faceUp: 'Put equal chips next to your bet, point one finger',
    faceDown: 'Put equal chips next to your bet, point one finger',
  },
  {
    action: 'Split',
    faceUp: 'Put equal chips next to your bet, make a V with two fingers',
    faceDown: 'Put equal chips next to your bet, make a V with two fingers',
  },
];

export function SignalsDemo() {
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const order = [2, 0, 3, 1];
  const target = SIGNALS[order[i % 4]];
  return (
    <div className="space-y-3">
      <table className="w-full text-sm">
        <thead className="text-muted">
          <tr>
            <th scope="col" className="text-left">
              Decision
            </th>
            <th scope="col" className="text-left">
              Face-up shoe game
            </th>
            <th scope="col" className="text-left">
              Hand-held game
            </th>
          </tr>
        </thead>
        <tbody>
          {SIGNALS.map((s) => (
            <tr key={s.action} className="border-t border-border">
              <th scope="row" className="py-1 text-left">
                {s.action}
              </th>
              <td>{s.faceUp}</td>
              <td>{s.faceDown}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="rounded-lg bg-surface2 p-3">
        <p className="font-semibold">
          Quick check: in a face-up game, which gesture means “{target.action}”?
        </p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {SIGNALS.map((s, k) => (
            <button
              key={s.action}
              type="button"
              disabled={pick !== null}
              onClick={() => setPick(k)}
              className={`btn justify-start border text-left text-sm disabled:opacity-100 ${pick === null ? 'border-border' : s === target ? 'border-best bg-best/15' : pick === k ? 'border-mistake bg-mistake/15' : 'border-border opacity-60'}`}
            >
              {s.faceUp}
            </button>
          ))}
        </div>
        {pick !== null && (
          <button type="button" className="btn-secondary mt-2" onClick={() => (setI(i + 1), setPick(null))}>
            Another one
          </button>
        )}
      </div>
    </div>
  );
}
