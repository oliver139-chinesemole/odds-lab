import { Link } from 'react-router-dom';
import { Ace } from '../components/mascot/Ace';
import { BASICS_LESSONS } from '../content/basics';
import { LessonPage } from '../features/lessons/LessonPage';
import { STATIC_META, usePageMeta } from '../seo';

export default function Basics() {
  usePageMeta(STATIC_META.basics);
  return (
    <div data-world="basics">
      <header className="world-hero gold-foil suit-texture relative mb-6 flex items-center justify-between gap-4 overflow-hidden rounded-[28px] p-5 shadow-lg sm:p-7">
        <div className="min-w-0">
          <p className="font-display text-sm font-semibold uppercase tracking-[0.2em] text-white/90">
            The probability lab
          </p>
          <h1 className="text-4xl font-bold sm:text-5xl">Probability basics</h1>
          <p className="on-hero-muted mt-1 max-w-2xl">
            Eight short lessons with no background needed. Every idea here comes back in every game. Prefer
            levels and stars? The same material is World 0 of the{' '}
            <Link to="/campaign/basics" className="font-semibold text-white underline decoration-2">
              campaign
            </Link>
            .
          </p>
        </div>
        <span className="hidden shrink-0 sm:block">
          <Ace size={120} mood="teaching" pose="wave" world="basics" />
        </span>
      </header>
      <LessonPage lessons={BASICS_LESSONS} />
    </div>
  );
}
