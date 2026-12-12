/** Pure helpers for scripts/pages-routes.ts: the list of routes and each route's page metadata. */
import { GAME_TABS, GAMES, type GameId, type GameTab } from '../src/config';
import { WORLDS } from '../src/features/campaign/levels';
import { gameMeta, levelMeta, STATIC_META, worldMeta, type PageMeta } from '../src/seo';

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
  'certificate/advanced',
  'privacy',
  'placement',
  'practice',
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

/** Title and description for a route, from the same functions the app uses in the browser. */
export function metaForRoute(route: string): PageMeta {
  if (route in STATIC_META) return STATIC_META[route];
  const [a, b, c] = route.split('/');
  if (a === 'campaign') {
    const w = WORLDS.find((x) => x.id === b)!;
    if (!c) return worldMeta(w.title, w.subtitle);
    const l = w.levels.find((x) => x.id === c);
    return levelMeta(w.title, l ? l.title : `${w.title} weak-spot drill`);
  }
  return gameMeta(a as GameId, (b ?? 'learn') as GameTab);
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** Rewrite the title, description, canonical URL and preview tags in the HTML template. */
export function applyMeta(html: string, meta: PageMeta, url: string): string {
  const t = esc(meta.title);
  const d = esc(meta.description);
  return html
    .replace(/<title>[^<]*<\/title>/, `<title>${t}</title>`)
    .replace(/(<meta\s+name="description"\s+content=")[^"]*"/, `$1${d}"`)
    .replace(/(<meta\s+property="og:title"\s+content=")[^"]*"/, `$1${t}"`)
    .replace(/(<meta\s+property="og:description"\s+content=")[^"]*"/, `$1${d}"`)
    .replace(/(<meta\s+name="twitter:title"\s+content=")[^"]*"/, `$1${t}"`)
    .replace(/(<meta\s+name="twitter:description"\s+content=")[^"]*"/, `$1${d}"`)
    .replace(/(<meta\s+property="og:url"\s+content=")[^"]*"/, `$1${url}"`)
    .replace(/(<link\s+rel="canonical"\s+href=")[^"]*"/, `$1${url}"`);
}
