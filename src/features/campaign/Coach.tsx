/** "Ace", the campaign coach: an original mascot (a friendly chip with a dealer's visor). */
import type { ReactNode } from 'react';

export function AceAvatar({
  size = 56,
  mood = 'happy',
}: {
  size?: number;
  mood?: 'happy' | 'thinking' | 'proud';
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="shrink-0">
      <circle cx="32" cy="34" r="26" fill="#0f766e" />
      <circle cx="32" cy="34" r="20" fill="#14b8a6" stroke="#ccfbf1" strokeWidth="2" strokeDasharray="6 5" />
      {/* visor */}
      <path d="M10 22 Q32 4 54 22 L50 26 Q32 14 14 26 Z" fill="#facc15" />
      <rect x="14" y="24" width="36" height="3" rx="1.5" fill="#a16207" />
      {/* eyes */}
      <circle cx="25" cy="35" r="3.2" fill="#042f2e" />
      <circle cx="39" cy="35" r="3.2" fill="#042f2e" />
      <circle cx="26" cy="34" r="1" fill="#fff" />
      <circle cx="40" cy="34" r="1" fill="#fff" />
      {/* mouth */}
      {mood === 'thinking' ? (
        <path d="M26 45 L38 44" stroke="#042f2e" strokeWidth="2.5" strokeLinecap="round" />
      ) : (
        <path
          d={mood === 'proud' ? 'M24 42 Q32 52 40 42' : 'M25 43 Q32 49 39 43'}
          stroke="#042f2e"
          strokeWidth="2.5"
          fill="none"
          strokeLinecap="round"
        />
      )}
      {/* A badge */}
      <circle cx="50" cy="50" r="8" fill="#fff" stroke="#0f766e" strokeWidth="2" />
      <text x="50" y="54" textAnchor="middle" fontSize="11" fontWeight="800" fill="#0f766e">
        A
      </text>
    </svg>
  );
}

export function CoachBubble({
  lines,
  mood,
  children,
}: {
  lines?: string[];
  mood?: 'happy' | 'thinking' | 'proud';
  children?: ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <AceAvatar mood={mood} />
      <div className="relative flex-1 rounded-2xl rounded-tl-sm border border-border bg-surface p-4">
        <p className="chip-label mb-1">Ace</p>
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
