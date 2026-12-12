import type { BossPlayerProps } from '../../../features/campaign/players';
import type { OddsRule } from '../table';
import { CrapsTable } from './CrapsTable';

/**
 * Campaign boss: a busy craps table with a budget and a loss limit. `setup.table` options: `minBet`,
 * `bets: 'full'` (adds come, don't come, lay odds, place 4/5/9/10 and buy 4/10) and `odds` (a
 * multiple of the line bet, or '345' for 3-4-5×; default 3).
 */
export default function CrapsBoss({ level, seed, bankroll, onDecision, onFinish }: BossPlayerProps) {
  const t = level.setup.table ?? {};
  const odds: OddsRule = t.odds === '345' || typeof t.odds === 'number' ? t.odds : 3;
  return (
    <CrapsTable
      seed={seed}
      start={bankroll?.start ?? 300}
      lossLimit={bankroll?.lossLimit}
      rolls={level.setup.rounds}
      minBet={(t.minBet as number) ?? 5}
      events={level.setup.events}
      overlay={level.setup.overlay ?? false}
      layout={t.bets === 'full' ? 'full' : 'classic'}
      odds={odds}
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
