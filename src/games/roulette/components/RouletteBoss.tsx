import type { BossPlayerProps } from '../../../features/campaign/players';
import type { WheelType } from '../wheel';
import { RouletteTable } from './RouletteTable';

/** Campaign boss: a bankroll-discipline session at the roulette table. */
export default function RouletteBoss({ level, seed, bankroll, onDecision, onFinish }: BossPlayerProps) {
  const t = level.setup.table ?? {};
  return (
    <RouletteTable
      seed={seed}
      wheel={(t.wheel as WheelType) ?? 'european'}
      start={bankroll?.start ?? 300}
      lossLimit={bankroll?.lossLimit}
      spins={level.setup.rounds}
      minBet={(t.minBet as number) ?? 1}
      maxShare={t.maxShare as number | undefined}
      events={level.setup.events}
      overlay={level.setup.overlay ?? true}
      onDecision={onDecision}
      onFinish={(s) =>
        onFinish({
          roundsCompleted: s.spins,
          chips: { start: s.start, end: s.end, expected: s.expected },
          lossLimitHit: s.lossLimitHit,
          walkedAway: s.walkedAway,
        })
      }
    />
  );
}
