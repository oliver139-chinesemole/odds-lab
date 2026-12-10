import { Suspense } from 'react';
import { MathPanel } from '../../components/MathPanel';
import { Loading } from '../../components/ui';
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
    <article className="min-w-0 space-y-5" aria-labelledby={`${lesson.id}-h`}>
      <header>
        <h2 id={`${lesson.id}-h`} className="text-2xl font-bold">
          {lesson.title} {done && <span className="ml-1 text-base text-best">✓ completed</span>}
        </h2>
        <p className="text-muted">{lesson.summary}</p>
      </header>
      {Demo && (
        <section className="card" aria-label="Try it">
          <h3 className="chip-label mb-3">Try it</h3>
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
        <h3 className="mb-3 text-lg font-bold">Check your understanding</h3>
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
              className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold ${
                selected === l.id ? 'bg-surface2 text-best' : 'hover:bg-surface2'
              }`}
            >
              <span
                aria-hidden="true"
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs ${done[l.id] ? 'bg-best text-bg' : 'bg-surface2'}`}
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
