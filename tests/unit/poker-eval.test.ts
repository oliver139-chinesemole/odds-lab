import { describe, expect, it } from 'vitest';
import { parseCards } from '../../src/core/cards';
import { mulberry32 } from '../../src/core/rng';
import {
  categoryOf,
  describeScore,
  evaluate,
  evaluateCards,
  STRAIGHT_FLUSH,
} from '../../src/games/poker/evaluator';

const ev = (s: string) => evaluateCards(parseCards(s));

describe('5-card enumeration reproduces §11 exactly', () => {
  it('counts every category out of 2,598,960', () => {
    const counts = new Array(10).fill(0); // index 9 = royal flush
    const h = new Int32Array(5);
    for (let a = 0; a < 48; a++)
      for (let b = a + 1; b < 49; b++)
        for (let c = b + 1; c < 50; c++)
          for (let d = c + 1; d < 51; d++)
            for (let e = d + 1; e < 52; e++) {
              h[0] = a;
              h[1] = b;
              h[2] = c;
              h[3] = d;
              h[4] = e;
              const s = evaluate(h, 5);
              const cat = categoryOf(s);
              if (cat === STRAIGHT_FLUSH && ((s >> 16) & 15) === 12) counts[9]++;
              else counts[cat]++;
            }
    expect(counts).toEqual([1_302_540, 1_098_240, 123_552, 54_912, 10_200, 5_108, 3_744, 624, 36, 4]);
    expect(counts.reduce((x, y) => x + y, 0)).toBe(2_598_960);
  });
});

describe('category boundaries and kickers', () => {
  const ordered = [
    'Ah Kd 9c 7s 3h', // high card
    '2h 2d 3c 4s 5h 9d Jc', // one pair (5-card: 2 2 J 9 5)
    '2h 2d 3c 3s 9h', // two pair
    '2h 2d 2c 9s Kh', // trips
    'Ah 2d 3c 4s 5h', // wheel straight
    '6h 2d 3c 4s 5h', // six-high straight beats wheel
    'Ah Kd Qc Js Th', // broadway
    '2h 4h 6h 8h Th', // flush
    '2h 2d 2c 3s 3h', // full house
    '2h 2d 2c 2s 3h', // quads
    'Ah 2h 3h 4h 5h', // steel wheel
    'Ah Kh Qh Jh Th', // royal
  ];
  it('orders hands across every category boundary', () => {
    for (let i = 1; i < ordered.length; i++)
      expect(ev(ordered[i]), `${ordered[i]} > ${ordered[i - 1]}`).toBeGreaterThan(ev(ordered[i - 1]));
  });
  it('resolves kickers and ties', () => {
    expect(ev('Ah Ad Kc 7s 3h')).toBeGreaterThan(ev('Ac As Qc 7d 3c'));
    expect(ev('Ah Ad Kc 7s 3h')).toBe(ev('Ac As Kd 7d 3c'));
    expect(ev('Kh Kd 5c 5s Ah')).toBeGreaterThan(ev('Kc Ks 5d 5h Qh'));
    expect(ev('Kh Kd 6c 6s 2h')).toBeGreaterThan(ev('Kc Ks 5d 5h Ah'));
    expect(ev('9h 9d 9c As 2h')).toBeGreaterThan(ev('9h 9d 9c Ks Qh'));
    expect(ev('Th Td Tc 2s 2h')).toBeGreaterThan(ev('9h 9d 9c As Ah'));
    expect(ev('Ah Jh 9h 7h 3h')).toBeGreaterThan(ev('Ad Jd 9d 7d 2d'));
    expect(ev('5h 5d 5c 5s Ah')).toBeGreaterThan(ev('5h 5d 5c 5s Kh'));
  });
  it('picks the best 5 of 7', () => {
    expect(describeScore(ev('Ah Kh Qh Jh Th 2c 2d'))).toBe('Royal flush');
    expect(describeScore(ev('9h 9d 9c 4s 4h 4d 2c'))).toBe('Full house, Nines full of Fours');
    expect(describeScore(ev('2h 3d 4c 5s 6h 7d 8c'))).toBe('Straight, Eight high');
    expect(describeScore(ev('Ah 2h 7h 9h Jh Kd Kc'))).toBe('Flush, Ace high');
    expect(describeScore(ev('Ah Ad Kh Kd Qh Qd 2c'))).toBe('Two pair, Aces and Kings');
    // two pair kicker comes from the best remaining card (Q beats the third pair's 2s? no: QQ is a pair; best kicker is Q)
    expect(ev('Ah Ad Kh Kd Qh Qd 2c')).toBe(ev('Ah Ad Kh Kd Qh 3c 2c'));
    expect(describeScore(ev('Ah 2d 3c 4s 5h Kd Kc'))).toBe('Straight, Five high');
  });
});

describe('speed', () => {
  it('evaluates at least 5M seven-card hands per second', () => {
    const rng = mulberry32(9);
    const N = 2_000_000;
    const hands = new Int32Array(N * 7);
    const used = new Uint8Array(52);
    for (let i = 0; i < N; i++) {
      used.fill(0);
      for (let k = 0; k < 7; k++) {
        let c: number;
        do c = Math.floor(rng() * 52);
        while (used[c]);
        used[c] = 1;
        hands[i * 7 + k] = c;
      }
    }
    // Best of five runs: other test files (the exact matchup table among them) run in parallel and compete for the CPU.
    let best = 0;
    let x = 0;
    // Callers (equity, bots, grid script) reuse one buffer per hand, so benchmark that way.
    const buf = new Int32Array(7);
    for (let run = 0; run < 5; run++) {
      const t0 = performance.now();
      for (let i = 0; i < N; i++) {
        const o = i * 7;
        buf[0] = hands[o];
        buf[1] = hands[o + 1];
        buf[2] = hands[o + 2];
        buf[3] = hands[o + 3];
        buf[4] = hands[o + 4];
        buf[5] = hands[o + 5];
        buf[6] = hands[o + 6];
        x ^= evaluate(buf, 7);
      }
      best = Math.max(best, N / ((performance.now() - t0) / 1000));
    }
    expect(x).not.toBe(-1);
    console.log(`evaluator: ${(best / 1e6).toFixed(1)}M hands/s`);
    expect(best).toBeGreaterThan(5_000_000);
  });
});
