/**
 * Punto banco baccarat: scoring and the fixed third-card rules (the "tableau").
 * Pure functions; the UI and simulations both use these.
 */
import type { Card } from '../../core/cards';

export type BaccaratOutcome = 'player' | 'banker' | 'tie';
export type BaccaratBet = 'player' | 'banker' | 'tie' | 'playerPair' | 'bankerPair';

/** Net payout per unit won (a losing bet loses 1 unit). */
export const PAYOUTS: Record<BaccaratBet, number> = {
  player: 1,
  banker: 0.95, // 1:1 minus 5% commission
  tie: 8,
  playerPair: 11,
  bankerPair: 11,
};

export const BET_LABELS: Record<BaccaratBet, string> = {
  player: 'Player',
  banker: 'Banker',
  tie: 'Tie',
  playerPair: 'Player Pair',
  bankerPair: 'Banker Pair',
};

/** Baccarat point value: A = 1, 2–9 face value, 10/J/Q/K = 0. */
export function cardPoints(card: Card): number {
  if (card.rank === 14) return 1;
  if (card.rank >= 10) return 0;
  return card.rank;
}

/** Hand total: sum of points, keeping only the last digit. */
export function handTotal(cards: readonly Card[]): number {
  let s = 0;
  for (const c of cards) s += cardPoints(c);
  return s % 10;
}

export function isNatural(twoCardTotal: number): boolean {
  return twoCardTotal >= 8;
}

/** Player rule: draw on 0–5, stand on 6–7 (8–9 is a natural, checked first). */
export function playerDraws(playerTotal: number): boolean {
  return playerTotal <= 5;
}

/**
 * Banker rule. If the player stood (playerThird = null), the banker draws on 0–5.
 * Otherwise the banker's decision depends on its total and the player's third card's points.
 */
export function bankerDraws(bankerTotal: number, playerThird: number | null): boolean {
  if (playerThird === null) return bankerTotal <= 5;
  switch (bankerTotal) {
    case 0:
    case 1:
    case 2:
      return true;
    case 3:
      return playerThird !== 8;
    case 4:
      return playerThird >= 2 && playerThird <= 7;
    case 5:
      return playerThird >= 4 && playerThird <= 7;
    case 6:
      return playerThird === 6 || playerThird === 7;
    default:
      return false;
  }
}

/** Plain-language reason for a banker decision (used by the tableau and drills). */
export function explainBanker(bankerTotal: number, playerThird: number | null): string {
  const draws = bankerDraws(bankerTotal, playerThird);
  const verb = draws ? 'draws' : 'stands';
  if (playerThird === null) {
    return `The player stood, so the banker follows the player's rule: draw on 0–5, stand on 6–7. Banker has ${bankerTotal}, so the banker ${verb}.`;
  }
  const rules: Record<number, string> = {
    0: 'With 0–2 the banker always draws.',
    1: 'With 0–2 the banker always draws.',
    2: 'With 0–2 the banker always draws.',
    3: "With 3 the banker draws unless the player's third card is an 8.",
    4: "With 4 the banker draws when the player's third card is 2–7.",
    5: "With 5 the banker draws when the player's third card is 4–7.",
    6: "With 6 the banker draws only when the player's third card is 6 or 7.",
    7: 'With 7 the banker always stands.',
  };
  return `${rules[bankerTotal] ?? 'The banker stands.'} The player's third card counts ${playerThird}, so the banker ${verb}.`;
}

export function explainPlayer(playerTotal: number): string {
  return playerDraws(playerTotal)
    ? `Player has ${playerTotal}. The player draws on 0–5.`
    : `Player has ${playerTotal}. The player stands on 6–7.`;
}

export interface BaccaratRound {
  player: Card[];
  banker: Card[];
  playerTotal: number;
  bankerTotal: number;
  outcome: BaccaratOutcome;
  natural: boolean;
  playerPair: boolean;
  bankerPair: boolean;
  /** Step-by-step narration of the deal, for lessons and screen readers. */
  steps: string[];
}

/** Deal one round. `draw` supplies the next card from the shoe (order: P, B, P, B, then thirds). */
export function dealRound(draw: () => Card): BaccaratRound {
  const player = [draw()];
  const banker = [draw()];
  player.push(draw());
  banker.push(draw());
  const steps: string[] = [];
  let pt = handTotal(player);
  let bt = handTotal(banker);
  steps.push(`Player's first two cards total ${pt}; banker's total ${bt}.`);
  const natural = isNatural(pt) || isNatural(bt);
  if (natural) {
    steps.push(`A natural ${Math.max(pt, bt)}: neither hand draws.`);
  } else {
    let playerThird: number | null = null;
    if (playerDraws(pt)) {
      const c = draw();
      player.push(c);
      playerThird = cardPoints(c);
      pt = handTotal(player);
      steps.push(`Player draws (0–5 draws). Third card counts ${playerThird}; player now has ${pt}.`);
    } else {
      steps.push(`Player stands on ${pt}.`);
    }
    if (bankerDraws(bt, playerThird)) {
      steps.push(explainBanker(bt, playerThird));
      banker.push(draw());
      bt = handTotal(banker);
      steps.push(`Banker now has ${bt}.`);
    } else {
      steps.push(explainBanker(bt, playerThird));
    }
  }
  const outcome: BaccaratOutcome = pt > bt ? 'player' : bt > pt ? 'banker' : 'tie';
  steps.push(
    outcome === 'tie'
      ? `Tie at ${pt}.`
      : `${outcome === 'player' ? 'Player' : 'Banker'} wins, ${Math.max(pt, bt)} to ${Math.min(pt, bt)}.`,
  );
  return {
    player,
    banker,
    playerTotal: pt,
    bankerTotal: bt,
    outcome,
    natural,
    playerPair: player[0].rank === player[1].rank,
    bankerPair: banker[0].rank === banker[1].rank,
    steps,
  };
}

/** Net result of a bet of `amount` on a finished round. Player/Banker bets push on a tie. */
export function settleBet(bet: BaccaratBet, amount: number, round: BaccaratRound): number {
  switch (bet) {
    case 'player':
      return round.outcome === 'player' ? amount : round.outcome === 'tie' ? 0 : -amount;
    case 'banker':
      return round.outcome === 'banker' ? amount * PAYOUTS.banker : round.outcome === 'tie' ? 0 : -amount;
    case 'tie':
      return round.outcome === 'tie' ? amount * PAYOUTS.tie : -amount;
    case 'playerPair':
      return round.playerPair ? amount * PAYOUTS.playerPair : -amount;
    case 'bankerPair':
      return round.bankerPair ? amount * PAYOUTS.bankerPair : -amount;
  }
}
