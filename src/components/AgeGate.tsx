import { useEffect, useRef } from 'react';
import { SITE_NAME } from '../config';
import { useApp } from '../store/appStore';
import { AceHead } from './mascot/Ace';

/**
 * First-visit age confirmation. Two equally weighted choices, nothing pre-selected,
 * the answer is stored only on this device. A fixed overlay (not <dialog>) so it is laid out
 * correctly from the first paint; the page behind it is made inert by the Layout.
 */
export function AgeGate() {
  const age = useApp((s) => s.ageGate);
  const setAge = useApp((s) => s.setAge);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (age !== 'unknown') return;
    const first = box.current?.querySelector('button');
    first?.focus();
    // Keep Tab inside the dialog.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !box.current) return;
      const items = Array.from(box.current.querySelectorAll<HTMLElement>('button, a[href]'));
      if (!items.length) return;
      const i = items.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && i <= 0) {
        e.preventDefault();
        items[items.length - 1].focus();
      } else if (!e.shiftKey && i === items.length - 1) {
        e.preventDefault();
        items[0].focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [age]);

  if (age === 'minor') {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-bg p-4"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="minor-h"
      >
        <div className="card max-w-md text-center">
          <span className="flex justify-center">
            <AceHead size={56} />
          </span>
          <h1 id="minor-h" className="mt-3 text-3xl font-bold">
            {SITE_NAME} is for adults
          </h1>
          <p className="mt-3 text-muted">
            This site teaches the math of casino games and is meant for people 18 or older (21+ where local
            law requires). Thanks for being honest.
          </p>
          <button type="button" className="btn-secondary mt-6" onClick={() => setAge('unknown')}>
            I answered by mistake
          </button>
        </div>
      </div>
    );
  }

  if (age !== 'unknown') return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-labelledby="age-h"
        aria-describedby="age-d"
        className="card max-h-[90vh] w-full max-w-[30rem] overflow-y-auto !p-6 text-ink"
      >
        <div className="flex items-center gap-3">
          <AceHead size={48} />
          <h1 id="age-h" className="text-3xl font-bold">
            Welcome to {SITE_NAME}
          </h1>
        </div>
        <p id="age-d" className="mt-3 text-muted">
          {SITE_NAME} is a free educational site about the math of casino games. No real money is ever
          involved. Please confirm your age to continue.
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <button type="button" className="btn-secondary" onClick={() => setAge('adult')}>
            I am 18 or older (21+ where required)
          </button>
          <button type="button" className="btn-secondary" onClick={() => setAge('minor')}>
            I am under 18
          </button>
        </div>
        <p className="mt-4 text-xs text-muted">Your answer is saved only in this browser.</p>
      </div>
    </div>
  );
}
