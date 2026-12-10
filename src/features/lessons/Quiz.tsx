import { useId, useState } from 'react';
import { useApp } from '../../store/appStore';
import { announce } from '../../store/announce';
import { renderInline } from './Markdown';
import type { QuizQuestion } from './types';
import { playTone } from '../../store/sound';

export function isCorrect(q: QuizQuestion, answer: number | null): boolean {
  if (answer === null || !Number.isFinite(answer)) return false;
  return q.kind === 'choice' ? answer === q.answer : Math.abs(answer - q.answer) <= q.tolerance;
}

/** One question with immediate feedback. Used by lesson quizzes and campaign levels. */
export function QuestionCard({
  q,
  onAnswered,
  number,
  total,
}: {
  q: QuizQuestion;
  onAnswered: (correct: boolean, answer: number) => void;
  number?: number;
  total?: number;
}) {
  const [answer, setAnswer] = useState<number | null>(null);
  const [text, setText] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const sound = useApp((s) => s.settings.sound);
  const id = useId();

  const submit = (a: number) => {
    if (submitted) return;
    setAnswer(a);
    setSubmitted(true);
    const ok = isCorrect(q, a);
    if (sound) playTone(ok);
    announce(ok ? 'Correct.' : 'Not quite.');
    onAnswered(ok, a);
  };
  const ok = submitted && isCorrect(q, answer);

  return (
    <div className="space-y-3" data-testid="question">
      {number !== undefined && total !== undefined && (
        <div className="chip-label">
          Question {number} of {total}
        </div>
      )}
      <p id={`${id}-p`} className="text-lg font-semibold">
        {renderInline(q.prompt)}
      </p>
      {q.kind === 'choice' ? (
        <div role="group" aria-labelledby={`${id}-p`} className="grid gap-2 sm:grid-cols-2">
          {q.options.map((o, i) => {
            const state = submitted ? (i === q.answer ? 'best' : i === answer ? 'mistake' : '') : '';
            return (
              <button
                key={i}
                type="button"
                disabled={submitted}
                onClick={() => submit(i)}
                className={`btn justify-start border text-left font-medium disabled:cursor-default disabled:opacity-100 ${
                  state === 'best'
                    ? 'border-best bg-best/15'
                    : state === 'mistake'
                      ? 'border-mistake bg-mistake/15'
                      : 'border-border bg-surface2 hover:border-best'
                }`}
              >
                <span aria-hidden="true" className="w-5 text-muted">
                  {state === 'best' ? '✓' : state === 'mistake' ? '✗' : String.fromCharCode(65 + i)}
                </span>
                <span>{renderInline(o)}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const v = parseFloat(text.replace(/[−–]/g, '-').replace(/[,%$\s]/g, ''));
            if (Number.isFinite(v)) submit(v);
          }}
        >
          <label className="flex flex-col gap-1">
            <span className="chip-label">Your answer{q.unit ? ` (${q.unit})` : ''}</span>
            <input
              inputMode="decimal"
              value={text}
              disabled={submitted}
              onChange={(e) => setText(e.target.value)}
              className="num w-40 rounded-lg border border-border bg-surface2 px-3 py-2 text-ink"
            />
          </label>
          <button type="submit" className="btn-primary" disabled={submitted || !text.trim()}>
            Check
          </button>
        </form>
      )}
      {submitted && (
        <div
          role="status"
          className={`rounded-lg border-l-4 p-3 text-sm ${ok ? 'border-best bg-best/10' : 'border-mistake bg-mistake/10'}`}
        >
          <strong>{ok ? '✓ Correct.' : '✗ Not quite.'}</strong>{' '}
          {q.kind === 'numeric' && !ok && (
            <span>
              The answer is {q.answer}
              {q.unit === '%' ? '%' : q.unit ? ` ${q.unit}` : ''}.{' '}
            </span>
          )}
          {renderInline(q.explain)}
        </div>
      )}
    </div>
  );
}

/** End-of-lesson quiz. Records the score and marks the lesson complete. */
export function Quiz({
  lessonId,
  questions,
  onDone,
}: {
  lessonId: string;
  questions: QuizQuestion[];
  onDone?: (score: number) => void;
}) {
  const [index, setIndex] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [finished, setFinished] = useState(false);
  const updateProgress = useApp((s) => s.updateProgress);
  const prev = useApp((s) => s.progress.quizzes[lessonId]);

  const next = () => {
    if (index + 1 < questions.length) {
      setIndex(index + 1);
      setAnswered(false);
      return;
    }
    const score = correct / questions.length;
    setFinished(true);
    updateProgress((p) => ({
      ...p,
      lessons: { ...p.lessons, [lessonId]: { completedAt: Date.now() } },
      quizzes: {
        ...p.quizzes,
        [lessonId]: {
          best: Math.max(score, p.quizzes[lessonId]?.best ?? 0),
          last: score,
          attempts: (p.quizzes[lessonId]?.attempts ?? 0) + 1,
        },
      },
    }));
    onDone?.(score);
  };

  if (finished) {
    return (
      <div className="space-y-3 text-center" role="status">
        <p className="text-2xl font-bold">
          {correct} / {questions.length} correct
        </p>
        <p className="text-muted">Lesson complete. Your best score is saved on this device.</p>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            setIndex(0);
            setCorrect(0);
            setAnswered(false);
            setFinished(false);
          }}
        >
          Try the quiz again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {prev && <p className="text-xs text-muted">Best so far: {Math.round(prev.best * 100)}%</p>}
      <QuestionCard
        key={index}
        q={questions[index]}
        number={index + 1}
        total={questions.length}
        onAnswered={(ok) => {
          setAnswered(true);
          if (ok) setCorrect((c) => c + 1);
        }}
      />
      {answered && (
        <button type="button" className="btn-primary" onClick={next} autoFocus>
          {index + 1 < questions.length ? 'Next question →' : 'Finish quiz'}
        </button>
      )}
    </div>
  );
}
