/**
 * Page titles and descriptions. Used in the browser (document.title, meta description) and by
 * scripts/pages-routes.ts, which writes them into each route's static HTML so link-preview bots
 * (which don't run JavaScript) see the right title, description and image.
 */
import { useEffect } from 'react';
import { GAMES, SITE_NAME, TAB_LABELS, type GameId, type GameTab } from './config';

export interface PageMeta {
  title: string;
  description: string;
}

export const DEFAULT_META: PageMeta = {
  title: `${SITE_NAME}: learn the math behind casino games`,
  description:
    'Learn the probability behind blackjack, poker, baccarat, roulette and craps, then practice decisions with fake chips. Free, no real money.',
};

const page = (title: string, description: string): PageMeta => ({
  title: `${title} · ${SITE_NAME}`,
  description,
});

export const STATIC_META: Record<string, PageMeta> = {
  '': DEFAULT_META,
  campaign: page(
    'Campaign',
    'Short levels from your first hand to a full casino night, with stars for good decisions, never for lucky chips.',
  ),
  basics: page(
    'Probability basics',
    'Probability, expected value, house edge, variance and the gambler’s fallacy, each with an interactive demo.',
  ),
  explorer: page(
    'Probability Explorer',
    'Poker outs and equity, pot odds, blackjack bust chance, dice sums and casino bet edges, with shareable links.',
  ),
  bankroll: page(
    'What to expect at the table',
    'Simulate 1,000 evenings of betting and see the real spread of results and the expected loss.',
  ),
  progress: page(
    'Your progress',
    'Campaign stars, lessons, drill accuracy and practice results, saved only in your browser.',
  ),
  glossary: page(
    'Glossary',
    'Plain-language definitions of EV, house edge, outs, pot odds, soft hands, DAS and more.',
  ),
  'responsible-gambling': page(
    'Responsible gambling',
    'Warning signs of problem gambling, why no strategy beats a negative-EV game, and where to get help.',
  ),
  about: page(
    'About',
    'What Odds Lab is, why it never involves real money, and how every number on the site is computed.',
  ),
  certificate: page(
    'Graduate certificate',
    'The printable Odds Lab Graduate certificate, earned by finishing Casino Night.',
  ),
  'certificate/advanced': page(
    'Advanced certificate',
    'The printable Odds Lab Advanced certificate, earned by finishing the Advanced tier and the Grand Final.',
  ),
  practice: page(
    'Practice',
    'Two-minute drills, tables with fake chips and odds tools for blackjack, poker, baccarat, roulette and craps.',
  ),
  placement: page(
    'Where should I start?',
    'An optional two-minute check that suggests where to start in each campaign world. It never locks anything.',
  ),
  privacy: page(
    'Privacy',
    'No accounts, no tracking: your progress stays in your browser, and you can export or delete it any time.',
  ),
};

const TAB_BLURB: Record<GameTab, string> = {
  learn: 'rules and a guided first hand',
  odds: 'exact probabilities and calculators',
  strategy: 'the best decisions and why',
  train: 'fast graded decision drills',
  play: 'practice rounds with fake chips and instant feedback',
};

export function gameMeta(game: GameId, tab: GameTab): PageMeta {
  const g = GAMES.find((x) => x.id === game)!;
  const title = tab === 'learn' ? g.name : `${g.name} ${TAB_LABELS[tab].toLowerCase()}`;
  return page(title, `${g.name}: ${TAB_BLURB[tab]}. ${g.blurb}`);
}

export const worldMeta = (title: string, subtitle: string): PageMeta =>
  page(`${title} · Campaign`, `${title}: ${subtitle}. Short levels with stars for good decisions.`);

export const levelMeta = (worldTitle: string, levelTitle: string): PageMeta =>
  page(
    levelTitle,
    `${worldTitle} campaign level: ${levelTitle}. Free practice with fake chips; stars come from good decisions.`,
  );

export const NOT_FOUND_META = page('Page not found', DEFAULT_META.description);

function setMeta(selector: string, attr: 'name' | 'property', key: string, value: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.content = value;
}

/** Set the browser tab title and description for the current page. */
export function usePageMeta(meta: PageMeta) {
  useEffect(() => {
    document.title = meta.title;
    setMeta('meta[name="description"]', 'name', 'description', meta.description);
    setMeta('meta[property="og:title"]', 'property', 'og:title', meta.title);
    setMeta('meta[property="og:description"]', 'property', 'og:description', meta.description);
  }, [meta.title, meta.description]);
}
