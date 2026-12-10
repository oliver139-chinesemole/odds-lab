import type { BossPlayerProps } from '../../../features/campaign/players';
import { BaccaratTable } from './BaccaratTable';

/** Campaign boss: a full mini-baccarat session under real-table conditions. */
export default function BaccaratBoss({ level, seed, bankroll, onDecision, onFinish }: BossPlayerProps) {
  const t = level.setup.table ?? {};
  return (
    <BaccaratTable
      seed={seed}
      start={bankroll?.start ?? 500}
      lossLimit={bankroll?.lossLimit}
      rounds={level.setup.rounds}
      minBet={t.minBet}
      maxBet={t.maxBet}
      sideBets={t.sideBets ?? true}
      overlay={level.setup.overlay ?? false}
      events={level.setup.events}
      decks={t.decks ?? 8}
      onDecision={onDecision}
      onFinish={(s) =>
        onFinish({
          roundsCompleted: s.roundsCompleted,
          chips: { start: s.start, end: s.end, expected: s.expected },
          lossLimitHit: s.lossLimitHit,
          walkedAway: s.walkedAway,
        })
      }
    />
  );
}
