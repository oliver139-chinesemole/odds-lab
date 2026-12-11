import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SITE_NAME } from '../config';
import { formatInt } from '../core/format';
import { AceAvatar } from '../features/campaign/Coach';
import { Ace } from '../components/mascot/Ace';
import { ACE_LINES } from '../content/ace';
import { CERTIFICATES, type CertificateKind } from '../features/campaign/certificates';

/** A gold foil seal (original art); prints in greyscale. */
function Seal({ word }: { word: string }) {
  const rays = Array.from({ length: 24 }, (_, i) => i * 15);
  return (
    <svg
      viewBox="0 0 120 120"
      width="104"
      height="104"
      className="cert-seal"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id="cert-seal-gold" cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#fff3b0" />
          <stop offset="55%" stopColor="#f2b51f" />
          <stop offset="100%" stopColor="#a86a00" />
        </radialGradient>
      </defs>
      <path d="M38 92 L28 118 L42 110 L50 120 L56 96 Z" fill="#c8233a" />
      <path d="M82 92 L92 118 L78 110 L70 120 L64 96 Z" fill="#9b1b2e" />
      {rays.map((a) => (
        <path
          key={a}
          d="M60 6 L64 18 L56 18 Z"
          fill="url(#cert-seal-gold)"
          transform={`rotate(${a} 60 60)`}
        />
      ))}
      <circle cx="60" cy="60" r="44" fill="url(#cert-seal-gold)" stroke="#a86a00" strokeWidth="2" />
      <circle cx="60" cy="60" r="35" fill="none" stroke="#fff6d0" strokeWidth="2" strokeDasharray="3 4" />
      <text
        x="60"
        y="56"
        textAnchor="middle"
        fontSize="11"
        fontWeight="800"
        fill="#6b4200"
        fontFamily="var(--font-display)"
      >
        ODDS LAB
      </text>
      <text
        x="60"
        y="72"
        textAnchor="middle"
        fontSize="10"
        fontWeight="700"
        fill="#6b4200"
        fontFamily="var(--font-display)"
      >
        {word}
      </text>
    </svg>
  );
}
import { badgeById, worldStars, WORLDS } from '../features/campaign/levels';
import { LESSON_SETS } from '../features/lessons/registry';
import { useApp } from '../store/appStore';
import { STATIC_META, usePageMeta } from '../seo';

export default function Certificate({ kind = 'graduate' }: { kind?: CertificateKind }) {
  const cert = CERTIFICATES[kind];
  const advanced = kind === 'advanced';
  usePageMeta(advanced ? STATIC_META['certificate/advanced'] : STATIC_META.certificate);
  const progress = useApp((s) => s.progress);
  const [name, setName] = useState('');
  const earned = (progress.campaign.levels[cert.level]?.stars ?? 0) > 0;
  if (!earned) {
    return (
      <div className="mx-auto max-w-xl py-10 text-center">
        <div className="flex justify-center">
          <AceAvatar mood="thinking" size={96} />
        </div>
        <h1 className="mt-3 text-3xl font-bold">Your certificate is waiting</h1>
        <p className="mt-2 text-muted">
          {advanced
            ? `Finish The Grand Final, the last level of Casino Night (it opens once every world’s Advanced final boss is cleared), to earn the ${SITE_NAME} Advanced certificate.`
            : `Finish Casino Night, the final world of the campaign, to earn the ${SITE_NAME} Graduate certificate.`}
        </p>
        <Link to="/campaign" className="btn-primary mt-6">
          Go to the campaign
        </Link>
      </div>
    );
  }
  const totalStars = WORLDS.reduce((s, w) => s + worldStars(progress, w), 0);
  const maxStars = WORLDS.reduce((s, w) => s + w.levels.length * 3, 0);
  const lessons = LESSON_SETS.flatMap((s) => s.lessons);
  const done = lessons.filter((l) => progress.lessons[l.id]).length;
  const quizzes = Object.values(progress.quizzes);
  const quizAvg = quizzes.length ? quizzes.reduce((s, q) => s + q.best, 0) / quizzes.length : 0;
  const drill = Object.values(progress.drills).flatMap((d) => d.history);
  const drillTotal = drill.reduce((s, h) => s + h.total, 0);
  const drillCorrect = drill.reduce((s, h) => s + h.correct, 0);
  const hands = Object.values(progress.practice).reduce((s, p) => s + p.hands, 0);
  const date = new Date(progress.campaign.levels[cert.level]?.lastPlayed || Date.now()).toLocaleDateString(
    undefined,
    { year: 'numeric', month: 'long', day: 'numeric' },
  );

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="chip-label">Name on the certificate (optional, not saved)</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-lg border border-border bg-surface2 px-3 py-2"
            maxLength={60}
          />
        </label>
        <button type="button" className="btn-primary" onClick={() => window.print()}>
          Print or save as PDF
        </button>
      </div>
      <article
        className="certificate cert-paper theme-light gold-foil relative mx-auto max-w-3xl rounded-[28px] p-8 text-center text-ink shadow-xl sm:p-12"
        aria-label={cert.title}
      >
        <div className="flex items-end justify-center gap-3">
          <Ace size={88} mood="proud" pose="thumbsUp" animate={false} />
          <Seal word={cert.seal} />
        </div>
        <p className="chip-label mt-3">{SITE_NAME}</p>
        <h1 className="mt-2 font-display text-5xl font-bold">{cert.title}</h1>
        <p className="mt-4 text-lg">This certifies that</p>
        <p className="mt-2 min-h-[2.5rem] border-b border-border font-serif text-3xl">{name || ' '}</p>
        <p className="mx-auto mt-4 max-w-xl">
          {advanced
            ? `has completed the Advanced tier of every world of the ${SITE_NAME} campaign and the Grand Final, and can work out the math behind every bet and decision taught there.`
            : `has completed every world of the ${SITE_NAME} campaign, from probability basics to a full Casino Night, and understands why the house wins and how good decisions reduce its edge.`}
        </p>
        <dl className="num mx-auto mt-6 grid max-w-xl grid-cols-2 gap-3 text-left text-sm sm:grid-cols-3">
          <div>
            <dt className="text-muted">Campaign stars</dt>
            <dd className="text-xl font-bold">
              {totalStars} / {maxStars}
            </dd>
          </div>
          <div>
            <dt className="text-muted">Lessons completed</dt>
            <dd className="text-xl font-bold">
              {done} / {lessons.length}
            </dd>
          </div>
          <div>
            <dt className="text-muted">Average best quiz score</dt>
            <dd className="text-xl font-bold">{Math.round(quizAvg * 100)}%</dd>
          </div>
          <div>
            <dt className="text-muted">Drill answers</dt>
            <dd className="text-xl font-bold">{formatInt(drillTotal)}</dd>
          </div>
          <div>
            <dt className="text-muted">Drill accuracy</dt>
            <dd className="text-xl font-bold">
              {drillTotal ? `${Math.round((drillCorrect / drillTotal) * 100)}%` : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-muted">Practice hands</dt>
            <dd className="text-xl font-bold">{formatInt(hands)}</dd>
          </div>
        </dl>
        {progress.campaign.badges.length > 0 && (
          <p className="mt-6 text-sm">
            Badges: {progress.campaign.badges.map((b) => badgeById(b)?.name ?? b).join(' · ')}
          </p>
        )}
        <p className="mt-6 text-sm text-muted">
          Awarded {date}. Fake chips only; no real money was involved.
        </p>
      </article>
      <p className="no-print mx-auto flex max-w-3xl items-center justify-center gap-2 text-center text-sm text-muted">
        <Ace size={40} mood="celebrating" />
        {advanced ? ACE_LINES.certificateAdvanced : ACE_LINES.certificate}
      </p>
    </div>
  );
}
