/**
 * Opaque heat-map colors whose text always meets 4.5:1 contrast. Mixing two theme colors in JS (instead of
 * CSS alpha) lets us pick black or white text, one of which always reaches at least 4.5:1.
 */
import { useMemo } from 'react';
import { useApp } from '../store/appStore';

type RGB = [number, number, number];

function readVar(name: string): RGB {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
  const parts = raw.split(/\s+/).map(Number);
  return parts.length === 3 && parts.every(Number.isFinite) ? (parts as RGB) : [128, 128, 128];
}

const lin = (c: number) => {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
export const luminance = ([r, g, b]: RGB) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);

/** Black or white, whichever contrasts more with the background. */
export const textOn = (bg: RGB) => (luminance(bg) > 0.179 ? '#000000' : '#ffffff');

/** Returns a function t∈[0,1] → { background, color } blending surface → accent color. */
export function useHeatScale(accent = 'best', base = 'surface-2') {
  const theme = useApp((s) => s.settings.theme);
  return useMemo(() => {
    void theme; // recompute when the theme (and so the CSS variables) changes
    if (typeof document === 'undefined') return () => ({ background: 'transparent', color: 'inherit' });
    const a = readVar(accent);
    const b = readVar(base);
    return (t: number) => {
      const k = Math.max(0, Math.min(1, t));
      const mix = b.map((x, i) => Math.round(x + (a[i] - x) * k)) as RGB;
      return { background: `rgb(${mix.join(' ')})`, color: textOn(mix) };
    };
  }, [theme, accent, base]);
}
