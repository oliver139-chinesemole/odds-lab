import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { getLevel, getWorld, openedByPlacement } from '../features/campaign/levels';
import { PLACEMENT_QUESTIONS, scorePlacement, type PlacementContext } from '../features/placement/placement';
import { DEFAULT_RULES } from '../games/blackjack/rules';
import { loadStrategy } from '../games/blackjack/strategyClient';
import { useApp } from '../store/appStore';
import { STATIC_META, usePageMeta } from '../seo';
import { Ace } from '../components/mascot/Ace';
import { ACE_LINES } from '../content/ace';

type Phase = 'intro' | 'quiz' | 'results';

export default function Placement() {
  usePageMeta(STATIC_META.placement);
  const [phase, setPhase] = useState<Phase>('intro');
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [ctx, setCtx] = useState<PlacementContext | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const i = answers.length;
  const q = PLACEMENT_QUESTIONS[i];

  // The blackjack answer comes from the strategy table, computed in the worker while you read.
  useEffect(() => {
    let live = true;
    void loadStrategy(DEFAULT_RULES).then((strategy) => live && setCtx({ strategy }));
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => heading.current?.focus(), [phase, i]);

  const answer = (choice: number | null) => {
    const next = [...answers, choice];
    setAnswers(next);
    if (next.length === PLACEMENT_QUESTIONS.length) setPhase('results');
  };

  if (phase === 'intro')
    return (
      <article className="card gold-foil suit-texture relative mx-auto max-w-2xl space-y-4 overflow-hidden">
        <div className="flex items-end gap-3">
          <Ace size={96} mood="teaching" pose="wave" />
          <p className="mb-5 rounded-2xl rounded-bl-sm border-[1.5px] border-border bg-surface2 px-3 py-2 text-sm font-semibold">
            {ACE_LINES.placementIntro}
          </p>
        </div>
        <h1 ref={heading} tabIndex={-1} className="text-4xl font-bold focus:outline-none">
          Where should I start?
        </h1>
        <p>
          Ten quick questions, about two minutes. Your answers suggest where to start in each campaign world,
          so you can skip what you already know.
        </p>
        <ul className="list-disc space-y-1 pl-6 text-muted">
          <li>It only suggests. Nothing is locked, whatever you answer.</li>
          <li>Not sure? Choose “Not sure” rather than guessing: the suggestion will be better.</li>
          <li>Opening levels early never gives you stars. Stars come from playing the levels.</li>
        </ul>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn-primary px-6 py-3" onClick={() => setPhase('quiz')}>
            Start the check
          </button>
          <Link to="/campaign" className="btn-ghost px-6 py-3">
            No thanks, go to the campaign
          </Link>
        </div>
      </article>
    );

  if (phase === 'quiz' && q)
    return (
      <article
        className="card mx-auto max-w-2xl space-y-4"
        data-testid="placement-question"
        data-world={q.world}
      >
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-semibold text-muted">
            Question {i + 1} of {PLACEMENT_QUESTIONS.length} · {getWorld(q.world)?.title}
          </p>
          <span className="h-2 w-24 overflow-hidden rounded-full bg-surface2" aria-hidden="true">
            <span
              className="block h-full rounded-full bg-goldFill"
              style={{ width: `${(i / PLACEMENT_QUESTIONS.length) * 100}%` }}
            />
          </span>
        </div>
        <h1 ref={heading} tabIndex={-1} className="text-2xl font-bold focus:outline-none sm:text-3xl">
          {q.prompt}
        </h1>
        <div role="group" aria-label="Answers" className="grid gap-2.5">
          {q.options.map((o, k) => (
            <button key={o} type="button" className="answer-card" onClick={() => answer(k)}>
              <span aria-hidden="true" className="answer-letter">
                {String.fromCharCode(65 + k)}
              </span>
              {o}
            </button>
          ))}
          <button type="button" className="btn-ghost justify-start" onClick={() => answer(null)}>
            Not sure
          </button>
        </div>
      </article>
    );

  return (
    <article className="mx-auto max-w-2xl space-y-6">
      <h1 ref={heading} tabIndex={-1} className="text-3xl font-extrabold focus:outline-none">
        Your suggested starting points
      </h1>
      {ctx ? <Results answers={answers} ctx={ctx} /> : <p role="status">Working out your results…</p>}
      <button
        type="button"
        className="btn-ghost"
        onClick={() => {
          setAnswers([]);
          setPhase('quiz');
        }}
      >
        Take the check again
      </button>
    </article>
  );
}

function Results({ answers, ctx }: { answers: (number | null)[]; ctx: PlacementContext }) {
  const progress = useApp((s) => s.progress);
  const updateProgress = useApp((s) => s.updateProgress);
  const { correct, worlds } = scorePlacement(answers, ctx);
  const skips = worlds.filter((w) => w.skipTo);
  const opened = skips.length > 0 && skips.every((w) => openedByPlacement(getLevel(w.skipTo!)!, progress));
  const firstGap = worlds.find((w) => !w.skipTo);

  return (
    <>
      <p className="text-lg">
        You got {correct.filter(Boolean).length} of {correct.length}.{' '}
        {firstGap
          ? `A good place to start: ${getWorld(firstGap.world)?.title}, level 1.`
          : 'You know the basics of every game. Start wherever you like: the drills will sharpen you.'}
      </p>
      <ul className="space-y-2" data-testid="placement-results">
        {worlds.map((w) => {
          const world = getWorld(w.world)!;
          const start = w.skipTo ? getLevel(w.skipTo)! : world.levels[0];
          const n = world.levels.indexOf(start) + 1;
          return (
            <li
              key={w.world}
              data-world={w.world}
              className="card flex items-center justify-between gap-2 !py-4 shadow-[inset_5px_0_0_rgb(var(--world-1))]"
            >
              <span className="min-w-0 flex-1">
                <strong>{world.title}</strong>{' '}
                <span className="text-sm text-muted">
                  ({w.right}/{w.total} right)
                </span>
                <br />
                Start at level {n}: {start.title}
              </span>
              {(!w.skipTo || opened) && (
                <Link className="btn-ghost" to={`/campaign/${world.id}/${start.id}`}>
                  Go →
                </Link>
              )}
            </li>
          );
        })}
      </ul>
      {skips.length > 0 && (
        <div className="card space-y-2">
          {opened ? (
            <p role="status">
              Done: the levels before each suggested start are open. You can still go back and play them any
              time.
            </p>
          ) : (
            <>
              <p>
                To start later in {skips.map((w) => getWorld(w.world)?.title).join(', ')}, open the levels up
                to each suggested start. This gives no stars, and each world's boss still needs stars from
                levels you play.
              </p>
              <button
                type="button"
                className="btn-primary"
                onClick={() =>
                  updateProgress((p) => ({
                    ...p,
                    campaign: {
                      ...p.campaign,
                      openedTo: {
                        ...p.campaign.openedTo,
                        ...Object.fromEntries(skips.map((w) => [w.world, w.skipTo!])),
                      },
                    },
                  }))
                }
              >
                Open the suggested levels
              </button>
            </>
          )}
        </div>
      )}
      <details className="card">
        <summary className="cursor-pointer font-bold">Check your answers</summary>
        <ol className="mt-2 list-decimal space-y-2 pl-6">
          {PLACEMENT_QUESTIONS.map((q, k) => (
            <li key={q.id}>
              <span className="font-semibold">{q.prompt}</span>{' '}
              <span className={correct[k] ? 'text-best' : 'text-mistake'}>{correct[k] ? '✓' : '✗'}</span>
              <br />
              Answer: {q.options[q.answer(ctx)]}. {q.explain(ctx)}
            </li>
          ))}
        </ol>
      </details>
    </>
  );
}
