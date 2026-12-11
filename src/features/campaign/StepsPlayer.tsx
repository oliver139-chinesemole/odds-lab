import { Suspense, useEffect, useRef, useState } from 'react';
import { parseCards } from '../../core/cards';
import { Hand } from '../../components/PlayingCard';
import { Loading } from '../../components/ui';
import { DEMOS } from '../lessons/demos';
import { renderInline } from '../lessons/Markdown';
import { QuestionCard } from '../lessons/Quiz';
import type { DecisionLog } from '../trainer/types';
import { CoachBubble } from './Coach';
import { DEAL_RENDERERS } from './players';
import type { LevelDef, LevelStep } from './types';
import { emitDecision } from '../../store/sessionLog';

const CLOSE_CALL = 0.0025;

export function choiceIsCorrect(step: Extract<LevelStep, { kind: 'choice' }>, index: number): boolean {
  const opt = step.options[index];
  if (step.options.some((o) => o.best)) return !!opt.best;
  const min = Math.min(...step.options.map((o) => o.evLoss));
  return opt.evLoss <= min + CLOSE_CALL;
}

function ScriptedHand({ level, index }: { level: LevelDef; index?: number }) {
  if (index === undefined) return null;
  const h = level.setup.scriptedHands?.[index];
  if (!h) return null;
  return (
    <div className="felt mb-3 flex flex-wrap gap-6 p-4">
      {h.hands.map((x, i) => (
        <Hand key={i} label={x.label} cards={parseCards(x.cards)} hideFirst={x.hideFirst} />
      ))}
    </div>
  );
}

/** Runs lesson / scenario / step-based boss levels from their `steps` data. */
export function StepsPlayer({
  level,
  onDecision,
  onFinish,
}: {
  level: LevelDef;
  onDecision: (d: DecisionLog) => void;
  onFinish: (rounds: number) => void;
}) {
  const steps = level.setup.steps ?? [];
  const [i, setI] = useState(0);
  const [answered, setAnswered] = useState<null | { correct: boolean; consequence?: string }>(null);
  const started = useRef(performance.now());
  const container = useRef<HTMLDivElement>(null);
  const step = steps[i];
  // Move focus to each new step so keyboard and screen-reader users start at its content.
  useEffect(() => {
    container.current?.focus({ preventScroll: false });
  }, [i]);
  const next = () => {
    if (i + 1 >= steps.length) return onFinish(steps.length);
    setI(i + 1);
    setAnswered(null);
    started.current = performance.now();
  };
  if (!step) return null;
  const Demo = step.kind === 'say' && step.demo ? DEMOS[step.demo] : null;
  const DealRenderer = step.kind === 'deal' ? DEAL_RENDERERS[level.setup.game] : null;

  return (
    <div ref={container} tabIndex={-1} className="space-y-4 focus:outline-none" data-testid="steps-player">
      <p className="chip-label">
        Step {i + 1} of {steps.length}
      </p>
      {step.kind === 'say' && (
        <>
          <CoachBubble lines={[step.text]} />
          <ScriptedHand level={level} index={step.hand} />
          {Demo && (
            <div className="card">
              <Suspense fallback={<Loading />}>
                <Demo />
              </Suspense>
            </div>
          )}
          <button type="button" className="btn-primary" onClick={next}>
            Continue →
          </button>
        </>
      )}

      {step.kind === 'question' && (
        <div className="card">
          <ScriptedHand level={level} index={step.hand} />
          <QuestionCard
            key={i}
            q={step.q}
            onAnswered={(correct, answer) => {
              setAnswered({ correct });
              emitDecision(onDecision, {
                spot: step.spot ?? `${level.id}-q${i}`,
                choice: String(answer),
                bestChoice: String(step.q.answer),
                evLoss: correct ? 0 : (step.evLoss ?? 0),
                timeMs: performance.now() - started.current,
                correct,
              });
            }}
          />
          {answered && (
            <>
              {!answered.correct && level.coach.onMistake && (
                <p className="mt-3 text-sm italic text-muted">Ace: {level.coach.onMistake}</p>
              )}
              <button type="button" className="btn-primary mt-3" onClick={next} autoFocus>
                Continue →
              </button>
            </>
          )}
        </div>
      )}

      {step.kind === 'choice' && (
        <div className="card space-y-3">
          <ScriptedHand level={level} index={step.hand} />
          <p className="text-lg font-semibold">{renderInline(step.prompt)}</p>
          <div className="grid gap-2">
            {step.options.map((o, k) => {
              const picked = answered?.consequence === o.consequence;
              const good = choiceIsCorrect(step, k);
              return (
                <button
                  key={k}
                  type="button"
                  disabled={!!answered}
                  onClick={() => {
                    const correct = choiceIsCorrect(step, k);
                    setAnswered({ correct, consequence: o.consequence });
                    const bestIdx = step.options.findIndex((_, j) => choiceIsCorrect(step, j));
                    emitDecision(onDecision, {
                      spot: step.spot,
                      choice: o.label,
                      bestChoice: step.options[bestIdx].label,
                      evLoss: Math.max(0, o.evLoss - Math.min(...step.options.map((x) => x.evLoss))),
                      timeMs: performance.now() - started.current,
                      correct,
                    });
                  }}
                  className={`btn justify-start border text-left disabled:opacity-100 ${
                    answered
                      ? good
                        ? 'border-best bg-best/15'
                        : picked
                          ? 'border-mistake bg-mistake/15'
                          : 'border-border opacity-60'
                      : 'border-border bg-surface2 hover:border-best'
                  }`}
                >
                  <span aria-hidden="true">
                    {answered ? (good ? '✓' : picked ? '✗' : '·') : String.fromCharCode(65 + k)}
                  </span>
                  {o.label}
                </button>
              );
            })}
          </div>
          {answered && (
            <div
              role="status"
              className={`rounded-lg border-l-4 p-3 text-sm ${answered.correct ? 'border-best bg-best/10' : 'border-mistake bg-mistake/10'}`}
            >
              <strong>{answered.correct ? '✓ Good call.' : '✗ Not the best choice.'}</strong>{' '}
              {answered.consequence}
              <div>
                <button type="button" className="btn-primary mt-3" onClick={next} autoFocus>
                  Continue →
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {step.kind === 'deal' && (
        <div className="space-y-3">
          {step.text && <CoachBubble lines={[step.text]} />}
          {DealRenderer ? (
            <DealRenderer seed={level.setup.seed ?? 1} rounds={step.rounds} onDone={next} />
          ) : (
            <button className="btn-primary" onClick={next}>
              Continue
            </button>
          )}
        </div>
      )}
    </div>
  );
}
