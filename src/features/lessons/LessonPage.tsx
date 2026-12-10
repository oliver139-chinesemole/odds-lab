import { useSearchParams } from 'react-router-dom';
import { LessonList, LessonView } from './LessonView';
import type { LessonDef } from './types';

/** Sidebar of lessons + the selected lesson. Used by /basics and by game Learn/Strategy tabs. */
export function LessonPage({ lessons, intro }: { lessons: LessonDef[]; intro?: React.ReactNode }) {
  const [params, setParams] = useSearchParams();
  const selected = lessons.find((l) => l.id === params.get('lesson'))?.id ?? lessons[0].id;
  const lesson = lessons.find((l) => l.id === selected)!;
  return (
    <div className="grid gap-6 lg:grid-cols-[16rem_1fr]">
      <aside className="min-w-0 lg:sticky lg:top-32 lg:self-start">
        {intro}
        <LessonList
          lessons={lessons}
          selected={selected}
          onSelect={(id) => {
            setParams((p) => {
              p.set('lesson', id);
              return p;
            });
            document.getElementById('main')?.scrollIntoView({ block: 'start' });
          }}
        />
      </aside>
      <LessonView key={lesson.id} lesson={lesson} />
    </div>
  );
}
