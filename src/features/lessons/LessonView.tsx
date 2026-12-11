import { Suspense } from 'react';
import { MathPanel } from '../../components/MathPanel';
import { Loading } from '../../components/ui';
import { Ace } from '../../components/mascot/Ace';
import { ACE_LINES } from '../../content/ace';
import { useApp } from '../../store/appStore';
import { DEMOS } from './demos';
import { Markdown } from './Markdown';
import { Quiz } from './Quiz';
import type { LessonDef } from './types';

/** Renders one lesson: demo → explanation → the math → quiz. */
export function LessonView({ lesson }: { lesson: LessonDef }) {
  const Demo = lesson.demo ? DEMOS[lesson.demo] : null;
  const done = useApp((s) => !!s.progress.lessons[lesson.id]);
  return (
    <article className="min-w-0 space-y-6" aria-labelledby={`${lesson.id}-h`}>
      <header className="world-hero suit-texture relative overflow-hidden rounded-[24px] px-5 py-4 shadow-lg">
        <h2 id={`${lesson.id}-h`} className="text-2xl font-bold sm:text-3xl">
          {lesson.title}{' '}
          {done && (
            <span className="sticker ml-1 inline-block rounded-full px-2.5 py-0.5 align-middle font-display text-sm">
              ✓ completed
            </span>
          )}
        </h2>
        <p className="on-hero-muted mt-1">{lesson.summary}</p>
      </header>
      {Demo && (
        <section className="lab-station" aria-label="Try it">
          <h3 className="lab-tab sticker rounded-full px-3 py-0.5 font-display text-sm font-semibold">
            Try it
          </h3>
          <div className="mb-3 flex items-end gap-2">
            <Ace size={58} pose="point" mood="teaching" />
            <p className="mb-2 rounded-2xl rounded-bl-sm border-[1.5px] border-border bg-surface px-3 py-1.5 text-sm font-semibold">
              {ACE_LINES.tryIt}
            </p>
          </div>
          <Suspense fallback={<Loading />}>
            <Demo />
          </Suspense>
        </section>
      )}
      <section className="card">
        <Markdown text={lesson.body} />
        {lesson.derivation && <MathPanel derivation={lesson.derivation} />}
      </section>
      <section className="card" aria-label="Quiz">
        <h3 className="mb-3 text-xl font-bold">Check your understanding</h3>
        <Quiz lessonId={lesson.id} questions={lesson.quiz} />
      </section>
    </article>
  );
}

/** A list of lessons with a picker; the selected lesson id is kept in the URL (?lesson=). */
export function LessonList({
  lessons,
  selected,
  onSelect,
}: {
  lessons: LessonDef[];
  selected: string;
  onSelect: (id: string) => void;
}) {
  const done = useApp((s) => s.progress.lessons);
  return (
    <nav aria-label="Lessons">
      <ol className="space-y-1">
        {lessons.map((l, i) => (
          <li key={l.id}>
            <button
              type="button"
              aria-current={selected === l.id ? 'page' : undefined}
              onClick={() => onSelect(l.id)}
              className={`flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-left text-sm font-semibold ${
                selected === l.id
                  ? 'bg-surface2 text-ink shadow-[inset_3px_0_0_rgb(var(--gold-fill))]'
                  : 'text-ink/90 hover:bg-surface2/70'
              }`}
            >
              <span
                aria-hidden="true"
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-display text-xs font-bold ${
                  done[l.id]
                    ? 'bg-best text-bg'
                    : selected === l.id
                      ? 'bg-goldFill text-onAccent'
                      : 'bg-surface2 ring-1 ring-border'
                }`}
              >
                {done[l.id] ? '✓' : i + 1}
              </span>
              {l.title}
              {done[l.id] && <span className="sr-only">(completed)</span>}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
