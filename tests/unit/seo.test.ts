import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { allRoutes, applyMeta, metaForRoute } from '../../scripts/pages-meta';
import { allLevels } from '../../src/features/campaign/levels';

describe('static pages for GitHub Pages', () => {
  const routes = allRoutes();
  it('covers every game tab, world and level', () => {
    expect(routes).toContain('blackjack/strategy');
    expect(routes).toContain('privacy');
    for (const l of allLevels()) expect(routes).toContain(`campaign/${l.world}/${l.id}`);
    expect(new Set(routes).size).toBe(routes.length);
  });
  it('gives each route its own title and description', () => {
    const titles = new Set(routes.map((r) => metaForRoute(r).title));
    expect(titles.size).toBe(routes.length);
    expect(metaForRoute('blackjack/strategy').title).toBe('Blackjack strategy · Odds Lab');
    expect(metaForRoute('campaign/poker/pk-15').title).toBe('Boss: The 6-max table · Odds Lab');
    for (const r of routes) expect(metaForRoute(r).description.length).toBeGreaterThan(40);
  });
  it('rewrites title, description, canonical and preview tags in the HTML template', () => {
    const template = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
    const html = applyMeta(
      template,
      { title: 'A & "B"', description: 'Desc <x>' },
      'https://example.test/x/',
    );
    expect(html).toContain('<title>A &amp; &quot;B&quot;</title>');
    expect(html.match(/content="Desc &lt;x>"/g)).toHaveLength(3); // description, og, twitter
    expect(html.match(/A &amp; &quot;B&quot;/g)).toHaveLength(3); // title, og, twitter
    expect(html).toContain('<meta property="og:url" content="https://example.test/x/"');
    expect(html).toContain('<link rel="canonical" href="https://example.test/x/"');
    expect(html).toContain('og-image.png');
  });
});
