/**
 * Confetti for new ★★★ and boss clears only (redesign §3.4, §6). Lazy-loaded, and never under
 * reduced motion (the setting or the system preference).
 */
export async function celebrate(): Promise<void> {
  if (typeof document === 'undefined' || document.documentElement.dataset.motion === 'reduce') return;
  const { default: confetti } = await import('canvas-confetti');
  const css = getComputedStyle(document.documentElement);
  const color = (v: string) => {
    const [r, g, b] = css.getPropertyValue(v).trim().split(/\s+/).map(Number);
    return `#${[r, g, b].map((x) => (x || 0).toString(16).padStart(2, '0')).join('')}`;
  };
  const colors = ['--gold-fill', '--pop-1', '--pop-2', '--pop-3', '--best'].map(color);
  const base = { colors, disableForReducedMotion: true, ticks: 220, scalar: 1.05 };
  void confetti({ ...base, particleCount: 90, spread: 75, origin: { x: 0.5, y: 0.35 } });
  setTimeout(
    () => void confetti({ ...base, particleCount: 50, angle: 60, spread: 55, origin: { x: 0, y: 0.6 } }),
    180,
  );
  setTimeout(
    () => void confetti({ ...base, particleCount: 50, angle: 120, spread: 55, origin: { x: 1, y: 0.6 } }),
    320,
  );
}
