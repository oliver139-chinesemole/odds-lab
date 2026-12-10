import type { BossPlayerProps } from '../../../features/campaign/players';
import { CrapsTable } from './CrapsTable';

/** Campaign boss: a busy craps table with a budget and a loss limit. */
export default function CrapsBoss({ level, seed, bankroll, onDecision, onFinish }: BossPlayerProps) {
  const t = level.setup.table ?? {};
  return (
    <CrapsTable
      seed={seed}
      start={bankroll?.start ?? 300}
      lossLimit={bankroll?.lossLimit}
      rolls={level.setup.rounds}
      minBet={(t.minBet as number) ?? 5}
      events={level.setup.events}
      overlay={level.setup.overlay ?? false}
      onDecision={onDecision}
      onFinish={(s) =>
        onFinish({
          roundsCompleted: s.rolls,
          chips: { start: s.start, end: s.end, expected: s.expected },
          lossLimitHit: s.lossLimitHit,
          walkedAway: s.walkedAway,
        })
      }
    />
  );
}
