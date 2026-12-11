/**
 * Progress page pieces (redesign §3.6, §2.3): world mastery medals on shelves, and Ace's visor
 * wardrobe. Both read only the badges already earned; nothing is bought, nothing is random.
 */
import type { WorldDef } from '../../features/campaign/types';
import { useId } from 'react';
import { unlockedVisors, type VisorStyle } from '../../design/visors';
import { ACE_LINES } from '../../content/ace';
import { Ace } from '../mascot/Ace';
import { IconLock } from '../club/Icons';

/** A mastery medal: gold disc with the world's ribbon when earned, a grey silhouette when not. */
export function Medal({ earned, size = 76 }: { earned: boolean; size?: number }) {
  const gold = `medal-gold-${useId().replace(/:/g, '')}`;
  return (
    <svg width={size} height={size * 1.25} viewBox="0 0 80 100" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={gold} cx="38%" cy="32%" r="70%">
          <stop offset="0%" stopColor="#fff3b0" />
          <stop offset="55%" stopColor="#ffcc3d" />
          <stop offset="100%" stopColor="#c48000" />
        </radialGradient>
      </defs>
      <path
        d="M22 0 L36 34 L28 40 L12 6 Z"
        fill={earned ? 'rgb(var(--world-1))' : 'rgb(var(--ink) / 0.15)'}
      />
      <path
        d="M58 0 L44 34 L52 40 L68 6 Z"
        fill={earned ? 'rgb(var(--world-2))' : 'rgb(var(--ink) / 0.12)'}
      />
      <circle cx="40" cy="64" r="30" fill={earned ? `url(#${gold})` : 'rgb(var(--ink) / 0.12)'} />
      <circle
        cx="40"
        cy="64"
        r="23"
        fill="none"
        stroke={earned ? '#fff6d0' : 'rgb(var(--ink) / 0.2)'}
        strokeWidth="2"
        strokeDasharray="3 4"
      />
      {earned ? (
        <>
          <path
            d="M40 47 l5 10.5 11.5 1.5-8.4 8 2.1 11.5L40 73l-10.2 5.5 2.1-11.5-8.4-8 11.5-1.5Z"
            fill="#fffaf0"
            stroke="#b07000"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <ellipse className="anim-medal-shine" cx="30" cy="50" rx="8" ry="4" fill="#fff" opacity="0.5" />
        </>
      ) : null}
    </svg>
  );
}

/** Badges on shelves, one per world. Earned medals shine; the rest show how to earn them. */
export function TrophyShelves({ worlds, badges }: { worlds: WorldDef[]; badges: readonly string[] }) {
  const rows = [worlds.slice(0, 4), worlds.slice(4)];
  return (
    <div className="space-y-5">
      {rows.map((row, r) => (
        <ul key={r} className="trophy-shelf grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-4">
          {row.map((w) => {
            const earned = badges.includes(w.badge.id);
            return (
              <li key={w.id} data-world={w.id} className="flex flex-col items-center text-center">
                <span className="relative">
                  <Medal earned={earned} />
                  {!earned && (
                    <span className="absolute bottom-3 left-1/2 -translate-x-1/2 text-muted">
                      <IconLock size={20} />
                    </span>
                  )}
                </span>
                <span className="mt-1 font-display font-semibold leading-tight">{w.badge.name}</span>
                <span className="text-xs text-muted">
                  {earned ? `${w.title}: earned` : `${w.title}: ${w.badge.description}`}
                </span>
                <span className="sr-only">{earned ? 'Badge earned.' : 'Not earned yet.'}</span>
              </li>
            );
          })}
        </ul>
      ))}
    </div>
  );
}

/** Pick Ace's visor. "Classic" is always there; each world's visor needs its mastery badge. */
export function VisorWardrobe({
  worlds,
  badges,
  value,
  onChange,
}: {
  worlds: WorldDef[];
  badges: readonly string[];
  value: VisorStyle | undefined;
  onChange: (v: VisorStyle | undefined) => void;
}) {
  const open = new Set(unlockedVisors(badges));
  const options: { id: VisorStyle | undefined; label: string; badge?: string }[] = [
    { id: undefined, label: 'Classic' },
    ...worlds.map((w) => ({ id: w.id as VisorStyle, label: w.title, badge: w.badge.name })),
  ];
  return (
    <div className="space-y-3">
      <div className="flex items-end gap-3">
        <Ace size={110} mood="proud" pose="thumbsUp" world={value} />
        <p className="mb-6 max-w-sm rounded-2xl rounded-bl-sm border-[1.5px] border-border bg-surface2 px-3 py-2 text-sm font-semibold">
          {ACE_LINES.wardrobe}
        </p>
      </div>
      <div role="radiogroup" aria-label="Ace's visor" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {options.map((o) => {
          const unlocked = o.id === undefined || open.has(o.id);
          const checked = value === o.id;
          return (
            <button
              key={o.id ?? 'classic'}
              type="button"
              role="radio"
              aria-checked={checked}
              disabled={!unlocked}
              onClick={() => onChange(o.id)}
              data-world={o.id}
              className={`flex items-center gap-2 rounded-[18px] border-2 p-2 text-left text-sm font-semibold disabled:cursor-not-allowed ${
                checked
                  ? 'border-goldFill bg-surface shadow-[0_3px_0_rgb(var(--gold-deep))]'
                  : 'border-border/70 bg-surface2/60 hover:border-goldFill/70'
              } ${unlocked ? '' : 'opacity-60'}`}
            >
              <span
                aria-hidden="true"
                className="h-7 w-7 shrink-0 rounded-full ring-2 ring-white/60"
                style={{ background: 'linear-gradient(135deg, rgb(var(--world-1)), rgb(var(--world-3)))' }}
              />
              <span className="min-w-0">
                <span className="block font-display leading-tight">{o.label}</span>
                {!unlocked && <span className="block text-xs font-normal text-muted">Earn “{o.badge}”</span>}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
