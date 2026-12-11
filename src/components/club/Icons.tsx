/** Small original line icons (24×24, currentColor). Decorative: always aria-hidden. */
import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement> & { size?: number };
const base = ({ size = 24, ...rest }: P) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  focusable: false,
  ...rest,
});

export const IconBook = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 6.5C10.5 5 8 4.5 4 4.8v13c4-.3 6.5.2 8 1.7 1.5-1.5 4-2 8-1.7v-13c-4-.3-6.5.2-8 1.7Z" />
    <path d="M12 6.5v13" />
  </svg>
);
export const IconTarget = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="8.5" />
    <circle cx="12" cy="12" r="5" />
    <circle cx="12" cy="12" r="1.6" fill="currentColor" />
  </svg>
);
export const IconMasks = (p: P) => (
  <svg {...base(p)}>
    <path d="M3 5.5c2.5 1 5.5 1 8 0v5.5c0 3-1.8 5-4 5s-4-2-4-5Z" />
    <path d="M13 9c2.5 1 5.5 1 8 0v5.5c0 3-1.8 5-4 5s-4-2-4-5" />
    <path d="M5.5 9.5h1M8 9.5h1M5.8 12.5c.8.7 1.8.7 2.6 0M15.5 13h1M18 13h1M15.8 17c.8-.7 1.8-.7 2.6 0" />
  </svg>
);
export const IconCrown = (p: P) => (
  <svg {...base(p)}>
    <path d="M3.5 8.5 8 12l4-6.5 4 6.5 4.5-3.5L19 18H5Z" fill="currentColor" fillOpacity="0.25" />
    <path d="M5 21h14" />
  </svg>
);
export const IconLock = (p: P) => (
  <svg {...base(p)}>
    <rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor" fillOpacity="0.2" />
    <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    <path d="M12 14.5v2.5" />
  </svg>
);
export const IconDice = (p: P) => (
  <svg {...base(p)}>
    <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
    <circle cx="8.5" cy="8.5" r="1.3" fill="currentColor" stroke="none" />
    <circle cx="15.5" cy="15.5" r="1.3" fill="currentColor" stroke="none" />
    <circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none" />
    <circle cx="15.5" cy="8.5" r="1.3" fill="currentColor" stroke="none" />
    <circle cx="8.5" cy="15.5" r="1.3" fill="currentColor" stroke="none" />
  </svg>
);
export const IconBrain = (p: P) => (
  <svg {...base(p)}>
    <path d="M9 4.5a3 3 0 0 0-3 3 3 3 0 0 0-2 5.2A3.2 3.2 0 0 0 7 18a2.6 2.6 0 0 0 5 .7V6a2.6 2.6 0 0 0-3-1.5Z" />
    <path d="M15 4.5a3 3 0 0 1 3 3 3 3 0 0 1 2 5.2A3.2 3.2 0 0 1 17 18a2.6 2.6 0 0 1-5 .7" />
    <path d="M8.5 10.5c1 0 1.8.6 2 1.5M15.5 10.5c-1 0-1.8.6-2 1.5" />
  </svg>
);
export const IconHome = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 11 12 4l8 7v8.5a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H5.5A1.5 1.5 0 0 1 4 19.5Z" />
  </svg>
);
export const IconMap = (p: P) => (
  <svg {...base(p)}>
    <path d="m3.5 6.5 5-2 7 2.5 5-2v13l-5 2-7-2.5-5 2Z" />
    <path d="M8.5 4.5v13M15.5 7v13" />
  </svg>
);
export const IconPractice = (p: P) => (
  <svg {...base(p)}>
    <rect x="4" y="5" width="9" height="13" rx="2" transform="rotate(-8 8.5 11.5)" />
    <rect
      x="11"
      y="5"
      width="9"
      height="13"
      rx="2"
      transform="rotate(8 15.5 11.5)"
      fill="currentColor"
      fillOpacity="0.2"
    />
  </svg>
);
export const IconCompass = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="m15.5 8.5-2 5-5 2 2-5Z" fill="currentColor" fillOpacity="0.25" />
  </svg>
);
export const IconTrophy = (p: P) => (
  <svg {...base(p)}>
    <path d="M8 4h8v5a4 4 0 0 1-8 0Z" />
    <path d="M8 6H5a2.5 2.5 0 0 0 3 4M16 6h3a2.5 2.5 0 0 1-3 4M12 13v3.5M8.5 20h7M10 16.5h4l.5 3.5h-5Z" />
  </svg>
);
export const IconFlame = (p: P) => (
  <svg {...base(p)}>
    <path
      d="M12 21c-3.6 0-6-2.4-6-5.6 0-3.4 3-5.1 3.4-8.4 2 1.3 2.6 3.2 2.3 4.6 1.3-.6 2-2 2-3.6 2.4 1.7 4.3 4.3 4.3 7.4 0 3.2-2.4 5.6-6 5.6Z"
      fill="currentColor"
      fillOpacity="0.25"
    />
  </svg>
);
export const IconGear = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="3.2" />
    <path d="M19.4 13.6a7.6 7.6 0 0 0 0-3.2l2-1.5-2-3.4-2.4 1a7.5 7.5 0 0 0-2.7-1.6L14 2.4h-4l-.4 2.5a7.5 7.5 0 0 0-2.7 1.6l-2.4-1-2 3.4 2 1.5a7.6 7.6 0 0 0 0 3.2l-2 1.5 2 3.4 2.4-1a7.5 7.5 0 0 0 2.7 1.6l.4 2.5h4l.4-2.5a7.5 7.5 0 0 0 2.7-1.6l2.4 1 2-3.4Z" />
  </svg>
);
export const IconCheck = (p: P) => (
  <svg {...base(p)}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);
export const IconSpark = (p: P) => (
  <svg {...base(p)}>
    <path
      d="M12 3c.6 4.5 2.4 6.4 7 7-4.6.6-6.4 2.5-7 7-.6-4.5-2.4-6.4-7-7 4.6-.6 6.4-2.5 7-7Z"
      fill="currentColor"
      fillOpacity="0.3"
    />
  </svg>
);

/** A filled star (for ratings). */
export function Star({
  filled,
  size = 20,
  className = '',
  onSticker,
}: {
  filled: boolean;
  size?: number;
  className?: string;
  /** Drawn on a white sticker: empty stars use the sticker's dark ink so they stay visible. */
  onSticker?: boolean;
}) {
  const ink = onSticker ? '--sticker-ink' : '--ink';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path
        d="M12 2.8 14.8 8.6l6.3.8-4.6 4.4 1.2 6.3L12 17.1 6.3 20.1l1.2-6.3L2.9 9.4l6.3-.8Z"
        fill={filled ? 'rgb(var(--gold-fill))' : `rgb(var(${ink}) / 0.12)`}
        stroke={filled ? 'rgb(var(--gold-deep))' : `rgb(var(${ink}) / 0.35)`}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}
