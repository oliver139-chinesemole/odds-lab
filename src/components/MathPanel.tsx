import 'katex/dist/katex.min.css';
import { BlockMath, InlineMath } from 'react-katex';
import type { ReactNode } from 'react';

/** One line of a derivation: a KaTeX formula with an optional plain-language note. */
export interface MathStep {
  tex: string;
  note?: string;
}

/** A derivation stored as data in a game's content.ts. */
export interface Derivation {
  title?: string;
  intro?: string;
  steps: MathStep[];
  outro?: string;
}

export function Tex({ children }: { children: string }) {
  return <InlineMath math={children} />;
}

/** Collapsible "Show the math" layer. Closed by default so beginners see plain language first. */
export function MathPanel({
  derivation,
  label = 'Show the math',
  children,
  defaultOpen,
}: {
  derivation?: Derivation;
  label?: string;
  children?: ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details className="group mt-3 rounded-lg border border-border bg-surface2/60" open={defaultOpen}>
      <summary className="flex min-h-[44px] cursor-pointer list-none items-center gap-2 px-3 py-2 text-sm font-semibold text-best">
        <span aria-hidden="true" className="inline-block transition-transform group-open:rotate-90">
          ▸
        </span>
        {derivation?.title ?? label}
      </summary>
      <div className="space-y-2 px-3 pb-3 text-sm">
        {derivation?.intro && <p className="text-muted">{derivation.intro}</p>}
        {derivation?.steps.map((s, i) => (
          <div key={i}>
            <BlockMath math={s.tex} />
            {s.note && <p className="text-muted">{s.note}</p>}
          </div>
        ))}
        {derivation?.outro && <p>{derivation.outro}</p>}
        {children}
      </div>
    </details>
  );
}
