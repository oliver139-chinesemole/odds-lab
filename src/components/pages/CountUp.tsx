/**
 * Count-up for calculator results (redesign §3.6, Explorer): when an input changes, the number
 * glides from its old value to the new one. Opt-in per area via <CountUpProvider>, and never under
 * reduced motion. The first render always shows the final value.
 */
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useReducedMotion } from '../../store/hooks';

const CountUpContext = createContext(false);

export function CountUpProvider({ children }: { children: ReactNode }) {
  return <CountUpContext.Provider value={true}>{children}</CountUpContext.Provider>;
}

export function useCountUp(value: number, durationMs = 450): number {
  const enabled = useContext(CountUpContext);
  const reduced = useReducedMotion();
  const animate = enabled && !reduced;
  const [shown, setShown] = useState(value);
  const current = useRef(value);

  useEffect(() => {
    if (!animate || current.current === value) {
      current.current = value;
      setShown(value);
      return;
    }
    const from = current.current;
    const start = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / durationMs);
      const v = from + (value - from) * (1 - (1 - k) ** 3);
      current.current = v;
      setShown(v);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, animate, durationMs]);

  return animate ? shown : value;
}
