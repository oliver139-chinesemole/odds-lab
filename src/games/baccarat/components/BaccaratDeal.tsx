import { useMemo, useState } from 'react';
import { Hand } from '../../../components/PlayingCard';
import { scriptedBaccaratRounds } from '../../../features/campaign/scripted';
import { announce } from '../../../store/announce';
import { handTotal } from '../engine';
import { roundFrames } from './BaccaratDemos';

/** Narrated, seeded deal used by lesson levels ("deal" steps). Calls onDone after the last frame. */
export function BaccaratDeal({ seed, rounds, onDone }: { seed: number; rounds: number; onDone: () => void }) {
  const deals = useMemo(() => scriptedBaccaratRounds(seed, rounds), [seed, rounds]);
  const [hand, setHand] = useState(0);
  const [frame, setFrame] = useState(0);
  const frames = useMemo(() => roundFrames(deals[hand]), [deals, hand]);
  const f = frames[frame];
  const r = deals[hand];
  const last = hand === rounds - 1 && frame === frames.length - 1;
  const advance = () => {
    if (last) return onDone();
    if (frame < frames.length - 1) {
      setFrame(frame + 1);
      announce(frames[frame + 1].text);
    } else {
      setHand(hand + 1);
      setFrame(0);
      announce(roundFrames(deals[hand + 1])[0].text);
    }
  };
  return (
    <div className="space-y-3" data-testid="scripted-deal">
      <p className="chip-label">
        Hand {hand + 1} of {rounds}
      </p>
      <div className="felt flex flex-wrap gap-8 p-4">
        <Hand label={`Player · ${handTotal(r.player.slice(0, f.p))}`} cards={r.player.slice(0, f.p)} />
        <Hand label={`Banker · ${handTotal(r.banker.slice(0, f.b))}`} cards={r.banker.slice(0, f.b)} />
      </div>
      <p className="min-h-[3rem]">{f.text}</p>
      <button type="button" className="btn-primary" onClick={advance} autoFocus>
        {last ? 'Continue' : 'Next step →'}
      </button>
    </div>
  );
}
