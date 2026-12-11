/** "Ace", the campaign coach. Thin wrappers around the full mascot (src/components/mascot/Ace.tsx). */
import type { ReactNode } from 'react';
import { Ace, type AceMood, type AcePose } from '../../components/mascot/Ace';

export function AceAvatar({
  size = 56,
  mood = 'happy',
  pose,
}: {
  size?: number;
  mood?: AceMood;
  pose?: AcePose;
}) {
  return <Ace size={size} mood={mood} pose={pose} />;
}

export function CoachBubble({
  lines,
  mood,
  pose,
  children,
}: {
  lines?: string[];
  mood?: AceMood;
  pose?: AcePose;
  children?: ReactNode;
}) {
  return (
    <div className="flex items-end gap-2 sm:gap-3">
      <AceAvatar size={76} mood={mood} pose={pose} />
      <div className="relative mb-2 flex-1 rounded-[22px] rounded-bl-md border-[1.5px] border-border bg-surface p-4 shadow-lg">
        <p className="chip-label mb-1 !text-accent">Ace</p>
        {lines?.map((l, i) => (
          <p key={i} className="mt-1 first:mt-0">
            {l}
          </p>
        ))}
        {children}
      </div>
    </div>
  );
}
