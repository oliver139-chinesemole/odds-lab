/**
 * Ace, the Odds Lab mascot: a friendly poker chip wearing a dealer's visor (original design).
 * One SVG built from parts: moods swap the eyes, brows and mouth; poses swap the arms. The visor
 * takes the current world's color. All motion is CSS (anim-* classes), off under reduced motion.
 */
import type { WorldId } from '../../design/worlds';
import { useApp } from '../../store/appStore';

export const ACE_MOODS = [
  'happy',
  'thinking',
  'proud',
  'surprised',
  'encouraging',
  'celebrating',
  'sleepy',
  'teaching',
] as const;
export const ACE_POSES = ['idle', 'wave', 'point', 'thumbsUp', 'cheer', 'shuffle'] as const;
export type AceMood = (typeof ACE_MOODS)[number];
export type AcePose = (typeof ACE_POSES)[number];

export interface AceProps {
  mood?: AceMood;
  pose?: AcePose;
  size?: number;
  animate?: boolean;
  /** Mouth flaps while dialogue is typing out. */
  talking?: boolean;
  world?: WorldId;
  /** Offsets the blink so several Aces on one page don't blink together (a fixed pattern). */
  blinkDelay?: number;
  className?: string;
}

const L = { x: 78, y: 111 };
const R = { x: 122, y: 111 };

/** Closed "happy" eyes: little upside-down U's. */
const happyArc = (e: { x: number; y: number }) =>
  `M${e.x - 9} ${e.y + 3} Q${e.x} ${e.y - 9} ${e.x + 9} ${e.y + 3}`;

/** Big sparkly eyes by mood. Closed-eye moods draw arcs instead of pupils. */
function Eyes({ mood }: { mood: AceMood }) {
  if (mood === 'proud' || mood === 'celebrating')
    return (
      <g>
        <path className="ace-line" strokeWidth="3.6" d={happyArc(L)} />
        <path className="ace-line" strokeWidth="3.6" d={happyArc(R)} />
      </g>
    );
  if (mood === 'sleepy')
    return (
      <g>
        <path className="ace-line" d={`M${L.x - 9} ${L.y} Q${L.x} ${L.y + 7} ${L.x + 9} ${L.y}`} />
        <path className="ace-line" d={`M${R.x - 9} ${R.y} Q${R.x} ${R.y + 7} ${R.x + 9} ${R.y}`} />
      </g>
    );
  const big = mood === 'surprised';
  const look =
    mood === 'thinking'
      ? { dx: 2.5, dy: -3.5 }
      : mood === 'teaching'
        ? { dx: 2, dy: 0.5 }
        : { dx: 0.5, dy: 1 };
  const pupil = big ? 5 : 7.2;
  return (
    <g>
      {[L, R].map((e, i) => (
        <g key={i}>
          <ellipse
            cx={e.x}
            cy={e.y}
            rx={big ? 12 : 10.8}
            ry={big ? 14 : 12.8}
            fill="#fff"
            stroke="rgb(var(--ace-ink))"
            strokeWidth="2.2"
          />
          <circle className="ace-ink" cx={e.x + look.dx} cy={e.y + look.dy + 1.2} r={pupil} />
          <circle cx={e.x + look.dx + 2.6} cy={e.y + look.dy - 2} r={big ? 1.6 : 2.7} fill="#fff" />
          <circle cx={e.x + look.dx - 2.2} cy={e.y + look.dy + 4} r={big ? 0.8 : 1.3} fill="#fff" />
        </g>
      ))}
    </g>
  );
}

function Brows({ mood }: { mood: AceMood }) {
  const d: Record<AceMood, [string, string]> = {
    happy: ['M71 93 Q78 90 86 92', 'M114 92 Q122 90 129 93'],
    thinking: ['M71 94 Q78 92 86 94', 'M114 88 Q122 83 129 89'],
    proud: ['M70 92 Q78 88 86 91', 'M114 91 Q122 88 130 92'],
    surprised: ['M70 88 Q78 82 86 87', 'M114 87 Q122 82 130 88'],
    encouraging: ['M70 94 Q79 93 86 89', 'M114 89 Q121 93 130 94'],
    celebrating: ['M70 90 Q78 85 86 89', 'M114 89 Q122 85 130 90'],
    sleepy: ['M70 96 L86 96', 'M114 96 L130 96'],
    teaching: ['M71 93 Q78 90 86 92', 'M114 89 Q122 84 129 90'],
  };
  return (
    <g>
      <path className="ace-brow" d={d[mood][0]} />
      <path className="ace-brow" d={d[mood][1]} />
    </g>
  );
}

/** A small open smile with a pink tongue: the default, cutest mouth. */
const OpenSmile = ({ talking }: { talking?: boolean }) => (
  <g className={talking ? 'anim-ace-talk' : undefined}>
    <path className="ace-ink" d="M91 132 Q100 146 109 132 Q100 135 91 132 Z" />
    <path
      d="M95 139.5 Q100 136.5 105 139.5 Q103 143.5 100 143.5 Q97 143.5 95 139.5 Z"
      fill="rgb(var(--ace-cheek))"
    />
  </g>
);

function Mouth({ mood, talking }: { mood: AceMood; talking?: boolean }) {
  switch (mood) {
    case 'surprised':
      return (
        <ellipse className={`ace-ink ${talking ? 'anim-ace-talk' : ''}`} cx="100" cy="139" rx="5.5" ry="7" />
      );
    case 'sleepy':
      return <ellipse className="ace-ink" cx="100" cy="138" rx="3" ry="3.6" />;
    case 'thinking':
      return <path className="ace-line" d="M94 138 Q98 135 102 138 Q106 141 109 137" />;
    case 'celebrating':
      return (
        <g className={talking ? 'anim-ace-talk' : undefined}>
          <path className="ace-ink" d="M86 130 Q100 154 114 130 Q100 134 86 130 Z" />
          <path d="M92 142 Q100 137 108 142 Q105 149 100 149 Q95 149 92 142 Z" fill="rgb(var(--ace-cheek))" />
        </g>
      );
    case 'encouraging':
      return <path className="ace-line" d="M91 135 Q100 142 109 135" />;
    default:
      return <OpenSmile talking={talking} />;
  }
}

const hand = (x: number, y: number) => <circle className="ace-hand" cx={x} cy={y} r="9.5" />;
const IDLE_LEFT = (
  <g>
    <path className="ace-arm" d="M47 122 Q33 135 34 150" />
    {hand(34, 154)}
  </g>
);
const IDLE_RIGHT = (
  <g>
    <path className="ace-arm" d="M153 122 Q167 135 166 150" />
    {hand(166, 154)}
  </g>
);

function Arms({ pose, animate }: { pose: AcePose; animate: boolean }) {
  switch (pose) {
    case 'wave':
      return (
        <g>
          {IDLE_LEFT}
          <g className={animate ? 'anim-ace-wave' : undefined}>
            <path className="ace-arm" d="M154 117 Q174 102 178 80" />
            {hand(179, 73)}
          </g>
        </g>
      );
    case 'point':
      return (
        <g>
          {IDLE_LEFT}
          <path className="ace-arm" d="M154 117 Q171 113 184 106" />
          <path
            d="M190 103 L198 98.5"
            stroke="rgb(var(--ace-chip-deep))"
            strokeWidth="9.5"
            strokeLinecap="round"
          />
          <path d="M190 103 L197.5 99" stroke="rgb(var(--ace-cream))" strokeWidth="5" strokeLinecap="round" />
          {hand(187, 105)}
        </g>
      );
    case 'thumbsUp':
      return (
        <g>
          {IDLE_LEFT}
          <path className="ace-arm" d="M154 121 Q173 118 176 103" />
          <circle className="ace-hand" cx="177" cy="96" r="11.5" />
          <path
            d="M171 88 L171 78"
            stroke="rgb(var(--ace-chip-deep))"
            strokeWidth="11.5"
            strokeLinecap="round"
          />
          <path d="M171 88 L171 78" stroke="rgb(var(--ace-cream))" strokeWidth="6.5" strokeLinecap="round" />
          <path
            d="M172 96 h9 M172 101 h8"
            stroke="rgb(var(--ace-chip-deep))"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </g>
      );
    case 'cheer':
      return (
        <g>
          <path className="ace-arm" d="M46 117 Q26 101 22 78" />
          {hand(21, 72)}
          <path className="ace-arm" d="M154 117 Q174 101 178 78" />
          {hand(179, 72)}
        </g>
      );
    case 'shuffle':
      return (
        <g>
          <path className="ace-arm" d="M47 126 Q53 152 78 158" />
          <path className="ace-arm" d="M153 126 Q147 152 122 158" />
          <g className={animate ? 'anim-shuffle' : undefined}>
            {[-16, 0, 16].map((r, i) => (
              <g key={r} transform={`rotate(${r} 100 168)`}>
                <rect
                  x="89"
                  y="138"
                  width="22"
                  height="30"
                  rx="4"
                  className="ace-cream"
                  stroke="rgb(var(--ace-ink))"
                  strokeWidth="1.6"
                />
                <text
                  x="100"
                  y="158"
                  textAnchor="middle"
                  fontSize="13"
                  fontWeight="700"
                  fill={i === 1 ? '#e0304a' : 'rgb(var(--ace-ink))'}
                >
                  {['♠', '♥', '♣'][i]}
                </text>
              </g>
            ))}
          </g>
          {hand(80, 158)}
          {hand(120, 158)}
        </g>
      );
    default:
      return (
        <g>
          {IDLE_LEFT}
          {IDLE_RIGHT}
        </g>
      );
  }
}

/** Things floating around Ace for some moods (sparkles, a heart, z's, a question mark). */
function Extras({ mood, animate }: { mood: AceMood; animate: boolean }) {
  const spark = (x: number, y: number, s: number, delay: number) => (
    <path
      key={`${x}-${y}`}
      className={`ace-spark ${animate ? 'anim-sparkle' : ''}`}
      style={animate ? { animationDelay: `${delay}s` } : undefined}
      d={`M${x} ${y - s} Q${x + s * 0.18} ${y - s * 0.18} ${x + s} ${y} Q${x + s * 0.18} ${y + s * 0.18} ${x} ${y + s} Q${x - s * 0.18} ${y + s * 0.18} ${x - s} ${y} Q${x - s * 0.18} ${y - s * 0.18} ${x} ${y - s} Z`}
    />
  );
  if (mood === 'celebrating' || mood === 'proud')
    return (
      <g>{[spark(24, 44, 10, 0), spark(178, 34, 8, 0.5), spark(186, 136, 6, 1), spark(16, 128, 5, 0.8)]}</g>
    );
  if (mood === 'happy')
    return (
      <path
        className={animate ? 'anim-sparkle' : undefined}
        style={animate ? { animationDelay: '0.3s' } : undefined}
        d="M170 50 C170 45 163 45 163 50 C163 55 170 58 170 60 C170 58 177 55 177 50 C177 45 170 45 170 50 Z"
        fill="rgb(var(--ace-cheek))"
      />
    );
  if (mood === 'sleepy')
    return (
      <g fill="rgb(var(--muted))" fontWeight="800" fontFamily="var(--font-display)">
        <text x="150" y="62" fontSize="15">
          z
        </text>
        <text x="163" y="45" fontSize="20">
          z
        </text>
      </g>
    );
  if (mood === 'thinking')
    return (
      <text
        x="160"
        y="58"
        fontSize="28"
        fontWeight="800"
        fill="rgb(var(--pop-2))"
        fontFamily="var(--font-display)"
      >
        ?
      </text>
    );
  if (mood === 'surprised')
    return (
      <text
        x="164"
        y="58"
        fontSize="28"
        fontWeight="800"
        fill="rgb(var(--pop-4))"
        fontFamily="var(--font-display)"
      >
        !
      </text>
    );
  return null;
}

/** The chip body: rim with rounded edge inserts, a cream face, a glossy highlight. */
function Chip() {
  return (
    <g>
      <circle className="ace-chip" cx="100" cy="112" r="60" />
      <g transform="translate(100 112)">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
          <rect
            key={a}
            className="ace-cream"
            x="-7.5"
            y="-60"
            width="15"
            height="14"
            rx="5"
            transform={`rotate(${a})`}
          />
        ))}
      </g>
      <circle cx="100" cy="112" r="60" fill="none" stroke="rgb(var(--ace-chip-deep))" strokeWidth="3" />
      <circle className="ace-chip-deep" cx="100" cy="112" r="47.5" />
      <circle className="ace-cream" cx="100" cy="112" r="44.5" />
      <circle
        cx="100"
        cy="112"
        r="40"
        fill="none"
        stroke="rgb(var(--ace-chip) / 0.5)"
        strokeWidth="2"
        strokeDasharray="4 6"
      />
      <path
        d="M52 96 Q62 64 98 56"
        fill="none"
        stroke="rgb(255 255 255 / 0.55)"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <circle cx="60" cy="110" r="2.6" fill="rgb(255 255 255 / 0.6)" />
    </g>
  );
}

export function Ace({
  mood = 'happy',
  pose = 'idle',
  size = 120,
  animate = true,
  talking,
  world,
  blinkDelay = 0,
  className = '',
}: AceProps) {
  // With no world given, Ace wears the visor the player picked on /progress (if any).
  const chosen = useApp((s) => s.progress.aceStyle);
  const visor = world ?? chosen;
  // The bob/cheer moves the whole <svg> (a compositor-friendly transform), not a group inside it.
  const body = animate ? (mood === 'celebrating' ? 'anim-ace-cheer' : 'anim-ace-bob') : '';
  const blinks = animate && mood !== 'sleepy' && mood !== 'proud' && mood !== 'celebrating';
  return (
    <svg
      viewBox="0 0 200 210"
      width={size}
      height={(size * 210) / 200}
      className={`shrink-0 overflow-visible ${body} ${className}`}
      data-world={visor}
      aria-hidden="true"
      focusable="false"
    >
      <ellipse className={undefined} cx="100" cy="197" rx="42" ry="7" fill="rgb(0 0 0 / 0.25)" />
      <g>
        {/* little legs and bean feet */}
        <rect className="ace-chip-deep" x="85" y="164" width="9" height="18" rx="4.5" />
        <rect className="ace-chip-deep" x="106" y="164" width="9" height="18" rx="4.5" />
        <ellipse className="ace-chip-deep" cx="86" cy="186" rx="13.5" ry="8.5" />
        <ellipse className="ace-chip-deep" cx="114" cy="186" rx="13.5" ry="8.5" />
        <ellipse cx="82" cy="183" rx="6" ry="2.6" fill="rgb(255 255 255 / 0.35)" />
        <ellipse cx="110" cy="183" rx="6" ry="2.6" fill="rgb(255 255 255 / 0.35)" />

        <Chip />

        {/* face */}
        <ellipse className="ace-cheek" cx="64" cy="129" rx="10" ry="6.5" />
        <ellipse className="ace-cheek" cx="136" cy="129" rx="10" ry="6.5" />
        <g
          className={blinks ? 'anim-ace-blink' : undefined}
          style={blinks ? { animationDelay: `${blinkDelay}s` } : undefined}
        >
          <Eyes mood={mood} />
        </g>
        <Brows mood={mood} />
        <Mouth mood={mood} talking={talking && animate} />

        {/* dealer's visor */}
        <path className="ace-visor-band" d="M46 86 Q100 34 154 86" />
        <path className="ace-visor" d="M30 84 Q100 36 170 84 Q100 66 30 84 Z" />
        <path className="ace-visor-shine" d="M52 75 Q100 50 148 75" />
        <circle cx="100" cy="69" r="8.5" fill="rgb(var(--world-3))" />
        <text
          x="100"
          y="73.5"
          textAnchor="middle"
          fontSize="12"
          fontWeight="800"
          fontFamily="var(--font-display)"
          className="ace-emblem"
        >
          A
        </text>

        <Arms pose={pose} animate={animate} />
        <Extras mood={mood} animate={animate} />
      </g>
    </svg>
  );
}

/** Just the head, for the header logo. */
export function AceHead({ size = 32 }: { size?: number }) {
  const chosen = useApp((s) => s.progress.aceStyle);
  return (
    <svg
      viewBox="30 30 140 150"
      width={size}
      height={size}
      data-world={chosen}
      aria-hidden="true"
      focusable="false"
      className="shrink-0"
    >
      <Chip />
      <ellipse className="ace-cheek" cx="64" cy="129" rx="10" ry="6.5" />
      <ellipse className="ace-cheek" cx="136" cy="129" rx="10" ry="6.5" />
      <Eyes mood="happy" />
      <OpenSmile />
      <path className="ace-visor" d="M30 84 Q100 36 170 84 Q100 66 30 84 Z" />
    </svg>
  );
}
