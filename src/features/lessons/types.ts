import type { Derivation } from '../../components/MathPanel';

export type QuizQuestion =
  | {
      kind: 'choice';
      prompt: string;
      options: string[];
      /** Index of the correct option. */
      answer: number;
      explain: string;
    }
  | {
      kind: 'numeric';
      prompt: string;
      answer: number;
      /** Accept answers within ± tolerance. */
      tolerance: number;
      unit?: string;
      explain: string;
    };

/** A lesson is pure data: demo first ("show"), then text ("tell"), then the math, then a quiz. */
export interface LessonDef {
  id: string;
  title: string;
  summary: string;
  /** Id in the demo registry (features/lessons/demos.tsx). */
  demo?: string;
  /** Markdown-lite: paragraphs, ## headings, lists, **bold**, *italic*, `code`, $tex$, [text](url), [[glossary-id|text]]. */
  body: string;
  derivation?: Derivation;
  quiz: QuizQuestion[];
}
