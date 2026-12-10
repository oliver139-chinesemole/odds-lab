import { useMemo, useState } from 'react';
import { Hand } from '../../../components/PlayingCard';
import { scriptedDealerHands } from '../../../features/campaign/scripted';
import { announce } from '../../../store/announce';
import { describeHand } from '../engine';

/** Narrated, seeded dealer hands for lesson levels ("deal" steps). */
export function BlackjackDeal({
  seed,
  rounds,
  onDone,
}: {
  seed: number;
  rounds: number;
  onDone: () => void;
}) {
  const hands = useMemo(() => scriptedDealerHands(seed, rounds), [seed, rounds]);
  const [h, setH] = useState(0);
  const [k, setK] = useState(2);
  const cards = hands[h].slice(0, k);
  const done = k >= hands[h].length;
  const last = h === rounds - 1 && done;
  const total = describeHand(cards);
  const text = done
    ? total.startsWith('Bust')
      ? `The dealer busts with ${total.replace('Bust ', '')}.`
      : `The dealer stands on ${total.toLowerCase()}.`
    : `Dealer has ${total.toLowerCase()}: below 17, so the dealer must hit.`;
  const next = () => {
    if (last) return onDone();
    if (!done) {
      setK(k + 1);
      announce(`Dealer draws. ${describeHand(hands[h].slice(0, k + 1))}.`);
    } else {
      setH(h + 1);
      setK(2);
    }
  };
  return (
    <div className="space-y-3" data-testid="scripted-deal">
      <p className="chip-label">
        Dealer hand {h + 1} of {rounds}
      </p>
      <div className="felt p-4">
        <Hand label={`Dealer · ${total}`} cards={cards} />
      </div>
      <p className="min-h-[2rem]">{text}</p>
      <button type="button" className="btn-primary" onClick={next} autoFocus>
        {last ? 'Continue' : done ? 'Next dealer hand →' : 'Dealer draws →'}
      </button>
    </div>
  );
}
