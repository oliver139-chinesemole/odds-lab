import { useEffect, useState } from 'react';
import { useApp } from './appStore';

export const useSettings = () => useApp((s) => s.settings);

function useMediaQuery(q: string): boolean {
  const [match, setMatch] = useState(() => typeof window !== 'undefined' && window.matchMedia?.(q).matches);
  useEffect(() => {
    const m = window.matchMedia?.(q);
    if (!m) return;
    const on = () => setMatch(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, [q]);
  return !!match;
}

/** True when animations should be skipped (setting, or OS preference when set to "system"). */
export function useReducedMotion(): boolean {
  const pref = useApp((s) => s.settings.reducedMotion);
  const os = useMediaQuery('(prefers-reduced-motion: reduce)');
  return pref === 'on' || (pref === 'system' && os);
}

/** Milliseconds for one dealing step, honoring animation speed and reduced motion. */
export function useDealDelay(): number {
  const speed = useApp((s) => s.settings.animationSpeed);
  const reduced = useReducedMotion();
  if (reduced) return 0;
  return speed === 'slow' ? 450 : speed === 'fast' ? 120 : 260;
}
