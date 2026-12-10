import type { BossPlayerProps } from '../../../features/campaign/players';
import { PokerTable } from './PokerTable';

/** Campaign boss: a 6-max table against mixed bots, graded on preflop and pot-odds decisions. */
export default function PokerBoss({ level, seed, onDecision, onFinish }: BossPlayerProps) {
  const t = level.setup.table ?? {};
  return (
    <PokerTable
      seed={seed}
      players={(t.players as 2 | 6) ?? 6}
      hands={level.setup.rounds}
      overlay={level.setup.overlay ?? false}
      profiles={t.profiles as string[] | undefined}
      events={level.setup.events}
      rebuy
      onDecision={onDecision}
      onFinish={(s) => onFinish({ roundsCompleted: s.hands })}
    />
  );
}
