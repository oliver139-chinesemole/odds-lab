/**
 * GitHub Pages has no SPA rewrites: unknown paths get 404.html with HTTP status 404, which breaks
 * Lighthouse, link previews and search engines. After the build, write an index.html for every
 * known route (dist/<route>/index.html) so each one is served with status 200, with that page's own
 * title, description and preview tags. 404.html remains the fallback for anything else.
 *
 * Run after `vite build`: tsx scripts/pages-routes.ts
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LIVE_URL } from '../src/config';
import { allRoutes, applyMeta, metaForRoute } from './pages-meta';

const here = dirname(fileURLToPath(import.meta.url));
const dist = resolve(here, '../dist');
const index = join(dist, 'index.html');
if (!existsSync(index)) throw new Error('dist/index.html not found: run the build first');

const template = readFileSync(index, 'utf8');
const routes = allRoutes();
for (const r of routes) {
  const dir = join(dist, r);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), applyMeta(template, metaForRoute(r), `${LIVE_URL}${r}/`));
}
console.log(`Wrote index.html for ${routes.length} routes.`);
