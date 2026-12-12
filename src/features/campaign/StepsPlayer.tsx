import { Suspense, useEffect, useRef, useState } from 'react';
import { parseCards } from '../../core/cards';
import { mulberry32, shuffle } from '../../core/rng';
import { Hand } from '../../components/PlayingCard';
import { Loading } from '../../components/ui';
import { DEMOS } from '../lessons/demos';
import { renderInline } from '../lessons/Markdown';
import { QuestionCard } from '../lessons/Quiz';
import type { QuizQuestion } from '../lessons/types';
import type { DecisionLog } from '../trainer/types';
import { CoachBubble } from './Coach';
import { DEAL_RENDERERS } from './players';
import type { LevelDef, LevelStep } from './types';
import { emitDecision } from '../../store/sessionLog';
import { Ace } from '../../components/mascot/Ace';
import type { WorldId } from '../../design/worlds';
import { useApp } from '../../store/appStore';
import { useReducedMotion } from '../../store/hooks';
import { playTone } from '../../store/sound';

const CLOSE_CALL = 0.0025;

export function choiceIsCorrect(step: Extract<LevelStep, { kind: 'choice' }>, index: number): boolean {
  const opt = step.options[index];
  if (step.options.some((o) => o.best)) return !!opt.best;
  const min = Math.min(...step.options.map((o) => o.evLoss));
  return opt.evLoss <= min + CLOSE_CALL;
}

/**
 * The order a step's options are shown in: a shuffle seeded by the level and step, so the right
 * answer isn't always in the same place (much of the data lists it first) yet every retry looks the
 * same. Grading still uses the data's own indices.
 */
export function optionOrder(key: string, n: number): number[] {
  let h = 2166136261;
  for (let k = 0; k < key.length; k++) h = Math.imul(h ^ key.charCodeAt(k), 16777619);
  return shuffle(
    Array.from({ length: n }, (_, k) => k),
    mulberry32(h >>> 0),
  );
}

/** A question as shown: choice options in their shown order, with the answer index following them. */
export function shownQuestion(q: QuizQuestion, key: string): QuizQuestion {
  if (q.kind !== 'choice') return q;
  const order = optionOrder(key, q.options.length);
  return { ...q, options: order.map((k) => q.options[k]), answer: order.indexOf(q.answer) };
}

/** An answer in words for the decision log: the option's label, or the number with its unit. */
export function answerText(q: QuizQuestion, answer: number): string {
  if (q.kind === 'choice') return q.options[answer] ?? String(answer);
  if (!Number.isFinite(answer)) return 'not a number';
  if (q.unit === '%') return `${answer}%`;
  if (q.unit === '$') return answer < 0 ? `−$${-answer}` : `$${answer}`;
  return q.unit ? `${answer} ${q.unit}` : String(answer);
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
  const sound = useApp((s) => s.settings.sound);
  const reduced = useReducedMotion();
  const world = level.world as WorldId;
  /** Record an answer: feedback sound (if on) and Ace's reaction come from the same flag. */
  const react = (correct: boolean) => {
    if (sound) playTone(correct);
  };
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
  const shownKey = `${level.id}:${i}`;
  const q = step.kind === 'question' ? shownQuestion(step.q, shownKey) : null;
  const order = step.kind === 'choice' ? optionOrder(shownKey, step.options.length) : [];
  const DealRenderer = step.kind === 'deal' ? DEAL_RENDERERS[level.setup.game] : null;

  return (
    <div ref={container} tabIndex={-1} className="space-y-4 focus:outline-none" data-testid="steps-player">
      <div className="flex items-center gap-3">
        <p className="chip-label shrink-0">
          Step {i + 1} of {steps.length}
        </p>
        {/* Progress as a rail of chips: done, current (gold), to come. */}
        <ol className="flex flex-1 flex-wrap items-center gap-1" aria-hidden="true">
          {steps.map((_, k) => (
            <li
              key={k}
              className={`h-3.5 w-3.5 rounded-full border-2 ${
                k < i
                  ? 'border-best bg-best'
                  : k === i
                    ? 'border-goldFill bg-goldFill'
                    : 'border-border bg-surface2'
              }`}
            />
          ))}
        </ol>
      </div>
      {step.kind === 'say' && (
        <>
          <CoachBubble
            lines={[step.text]}
            mood={Demo ? 'teaching' : 'happy'}
            pose={Demo ? 'point' : 'idle'}
          />
          <ScriptedHand level={level} index={step.hand} />
          {Demo && (
            <div className="card overflow-hidden !p-0" data-world={world}>
              <p
                className="px-4 py-1.5 font-display text-sm font-semibold uppercase tracking-[0.18em] text-white"
                style={{ background: 'linear-gradient(90deg, rgb(var(--world-1)), rgb(var(--world-3)))' }}
              >
                Try it!
              </p>
              <div className="p-4 sm:p-6">
                <Suspense fallback={<Loading />}>
                  <Demo />
                </Suspense>
              </div>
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
            q={q!}
            onAnswered={(correct, answer) => {
              setAnswered({ correct });
              react(correct);
              emitDecision(onDecision, {
                spot: step.spot ?? `${level.id}-q${i}`,
                choice: answerText(q!, answer),
                bestChoice: answerText(q!, q!.answer),
                evLoss: correct ? 0 : (step.evLoss ?? 0),
                timeMs: performance.now() - started.current,
                correct,
              });
            }}
          />
          {answered && (
            // The question card already shows Ace's reaction; here only the coach's tip and Continue.
            <div className="mt-3">
              {!answered.correct && level.coach.onMistake && (
                <p className="mb-2 text-sm italic text-muted">Ace: {level.coach.onMistake}</p>
              )}
              <button type="button" className="btn-primary" onClick={next} autoFocus>
                Continue →
              </button>
            </div>
          )}
        </div>
      )}

      {step.kind === 'choice' && (
        <div className="card space-y-3">
          <ScriptedHand level={level} index={step.hand} />
          <p className="text-lg font-semibold">{renderInline(step.prompt)}</p>
          <div className="grid gap-2">
            {order.map((k, shown) => {
              const o = step.options[k];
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
                    react(correct);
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
                  className={`btn !justify-start !rounded-2xl border-2 !py-3 text-left disabled:opacity-100 ${
                    answered
                      ? good
                        ? 'border-best bg-best/15'
                        : picked
                          ? 'border-mistake bg-mistake/15'
                          : 'border-border opacity-60'
                      : 'border-border bg-surface2 hover:-translate-y-0.5 hover:border-accent'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold ${
                      answered
                        ? good
                          ? 'bg-best text-bg'
                          : picked
                            ? 'bg-mistake text-bg'
                            : 'bg-surface'
                        : 'bg-goldFill text-onAccent'
                    }`}
                  >
                    {answered ? (good ? '✓' : picked ? '✗' : '·') : String.fromCharCode(65 + shown)}
                  </span>
                  {o.label}
                </button>
              );
            })}
          </div>
          {answered && (
            <div
              role="status"
              className={`flex items-end gap-3 rounded-[22px] border-2 p-4 pr-3 ${
                answered.correct ? 'border-best/70 bg-best/15' : 'border-mistake/70 bg-mistake/15'
              } ${reduced ? '' : answered.correct ? 'anim-slide-up' : 'anim-slide-up anim-shake'}`}
            >
              <div className="min-w-0 flex-1 text-sm">
                <strong className="font-display text-lg">
                  {answered.correct ? '✓ Good call.' : '✗ Not the best choice.'}
                </strong>{' '}
                <span className="block sm:inline">{answered.consequence}</span>
                <div>
                  <button type="button" className="btn-primary mt-3" onClick={next} autoFocus>
                    Continue →
                  </button>
                </div>
              </div>
              <Ace
                size={70}
                mood={answered.correct ? 'happy' : 'encouraging'}
                pose={answered.correct ? 'thumbsUp' : 'idle'}
                world={world}
                animate={!reduced}
                className="hidden sm:block"
              />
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
