import type { BossPlayerProps } from '../../../features/campaign/players';
import { DEFAULT_RULES } from '../rules';
import { BlackjackTable } from './BlackjackTable';

/** Campaign boss: a full blackjack session under real-table conditions. */
export default function BlackjackBoss({ level, seed, bankroll, onDecision, onFinish }: BossPlayerProps) {
  const t = level.setup.table ?? {};
  return (
    <BlackjackTable
      rules={{ ...DEFAULT_RULES, ...level.setup.rules }}
      seed={seed}
      start={bankroll?.start ?? 500}
      lossLimit={bankroll?.lossLimit}
      rounds={level.setup.rounds}
      minBet={t.minBet}
      maxBet={t.maxBet}
      sideBet={t.sideBets ?? false}
      timerSec={level.setup.timerSec}
      overlay={level.setup.overlay ?? false}
      events={level.setup.events}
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
