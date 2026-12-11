/**
 * GitHub Pages has no SPA rewrites: unknown paths get 404.html with HTTP status 404, which breaks
 * Lighthouse, link previews and search engines. After the build, write a copy of index.html for
 * every known route (dist/<route>/index.html) so each one is served with status 200.
 * 404.html remains the fallback for anything else.
 *
 * Run after `vite build`: tsx scripts/pages-routes.ts
 */
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GAME_TABS, GAMES } from '../src/config';
import { WORLDS } from '../src/features/campaign/levels';

const STATIC = [
  'campaign',
  'basics',
  'explorer',
  'bankroll',
  'progress',
  'glossary',
  'responsible-gambling',
  'about',
  'certificate',
];

export function allRoutes(): string[] {
  const routes = [...STATIC];
  for (const g of GAMES) {
    routes.push(g.id);
    for (const t of GAME_TABS) if (t !== 'learn') routes.push(`${g.id}/${t}`);
  }
  for (const w of WORLDS) {
    routes.push(`campaign/${w.id}`, `campaign/${w.id}/weak-spot`);
    for (const l of w.levels) routes.push(`campaign/${w.id}/${l.id}`);
  }
  return routes;
}

const here = dirname(fileURLToPath(import.meta.url));
const dist = resolve(here, '../dist');
const index = join(dist, 'index.html');
if (!existsSync(index)) throw new Error('dist/index.html not found: run the build first');

const routes = allRoutes();
for (const r of routes) {
  const dir = join(dist, r);
  mkdirSync(dir, { recursive: true });
  copyFileSync(index, join(dir, 'index.html'));
}
console.log(`Wrote index.html for ${routes.length} routes.`);
