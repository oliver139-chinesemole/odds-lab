import { Link } from 'react-router-dom';
import { BASICS_LESSONS } from '../content/basics';
import { LessonPage } from '../features/lessons/LessonPage';
import { STATIC_META, usePageMeta } from '../seo';

export default function Basics() {
  usePageMeta(STATIC_META.basics);
  return (
    <div>
      <h1 className="text-3xl font-extrabold">Probability basics</h1>
      <p className="mb-6 mt-1 max-w-2xl text-muted">
        Eight short lessons with no background needed. Every idea here comes back in every game. Prefer levels
        and stars? The same material is World 0 of the{' '}
        <Link to="/campaign/basics" className="text-best underline">
          campaign
        </Link>
        .
      </p>
      <LessonPage lessons={BASICS_LESSONS} />
    </div>
  );
}
