import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SITE_NAME } from '../config';
import { formatInt } from '../core/format';
import { AceAvatar } from '../features/campaign/Coach';
import { badgeById, worldStars, WORLDS } from '../features/campaign/levels';
import { LESSON_SETS } from '../features/lessons/registry';
import { useApp } from '../store/appStore';
import { STATIC_META, usePageMeta } from '../seo';

export default function Certificate() {
  usePageMeta(STATIC_META.certificate);
  const progress = useApp((s) => s.progress);
  const [name, setName] = useState('');
  const earned = (progress.campaign.levels['cn-01']?.stars ?? 0) > 0;
  if (!earned) {
    return (
      <div className="mx-auto max-w-xl py-10 text-center">
        <div className="flex justify-center">
          <AceAvatar mood="thinking" size={72} />
        </div>
        <h1 className="mt-3 text-2xl font-extrabold">Your certificate is waiting</h1>
        <p className="mt-2 text-muted">
          Finish Casino Night, the final world of the campaign, to earn the {SITE_NAME} Graduate certificate.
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
  const date = new Date(progress.campaign.levels['cn-01']?.lastPlayed || Date.now()).toLocaleDateString(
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
        className="certificate mx-auto max-w-3xl rounded-2xl border-4 border-double border-accent bg-surface p-8 text-center sm:p-12"
        aria-label="Graduate certificate"
      >
        <div className="flex justify-center">
          <AceAvatar mood="proud" size={72} />
        </div>
        <p className="chip-label mt-3">{SITE_NAME}</p>
        <h1 className="mt-2 font-serif text-4xl font-extrabold">Graduate Certificate</h1>
        <p className="mt-4 text-lg">This certifies that</p>
        <p className="mt-2 min-h-[2.5rem] border-b border-border font-serif text-3xl">{name || ' '}</p>
        <p className="mx-auto mt-4 max-w-xl">
          has completed every world of the {SITE_NAME} campaign, from probability basics to a full Casino
          Night, and understands why the house wins and how good decisions reduce its edge.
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
    </div>
  );
}
