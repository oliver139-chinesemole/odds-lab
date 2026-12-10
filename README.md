# Odds Lab

A free, static website that teaches how casino games work through the math behind them: rules, probabilities, best decisions (by expected value) and practice with fake chips. No real money, no accounts, no backend. Progress is stored in the browser under one key (`oddslab:v1`).

The site name is a single constant: `SITE_NAME` in `src/config.ts`.

## Run

Requires Node 20.19+ or 22.12+.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + production build into dist/
npm run preview    # serve the production build
```

Deploy `dist/` to any static host. SPA fallbacks are included for Netlify (`public/_redirects`) and Vercel (`vercel.json`):

- **Vercel:** import the repo; framework preset "Vite", build command `npm run build`, output directory `dist`.
- **Netlify:** build command `npm run build`, publish directory `dist`.

## Test

```bash
npm test           # Vitest unit tests (engine, probabilities vs. spec §11, campaign grading, persistence)
npm run test:e2e   # Playwright smoke tests (builds and serves the app first)
npm run lint       # ESLint (bans Math.random: all randomness goes through src/core/rng.ts)
npm run typecheck
```

The first Playwright run may need `npx playwright install chromium`.

The end-to-end suite includes an accessibility audit (axe-core, WCAG 2.1 A/AA, both themes, 25 routes plus interactive states such as dialogs, drills and mid-hand tables) and a check that no page scrolls sideways on a 360px phone.

## Quality results (last run)

| Check | Result |
|---|---|
| Unit tests (Vitest) | 188 passing, including every §11 reference value |
| End-to-end (Playwright) | 26 passing; every boss level is played at 360px with the keyboard only |
| axe-core | No serious or critical violations |
| Lighthouse, game hubs (mobile, simulated throttling, first visit) | Performance 96–100, Accessibility 100 |

## Regenerate precomputed data

```bash
npm run gen:poker-grid   # writes src/games/poker/data/*.json (Hold'em 169-hand equity grid)
```

## Layout

```
src/core/            pure TS: cards, seeded RNG, combinatorics, stats, Monte Carlo runner
src/games/<game>/    engine, probability, drills, lesson content and UI per game
src/features/        lessons, trainer (drills + spaced repetition), campaign, bankroll simulator
src/workers/         one compute worker; heavy tasks are registered in tasks.ts
src/pages/           route components
src/store/           the single persisted zustand store + storage wrapper
tests/unit, tests/e2e
```

### Adding a campaign level

Add an entry to the world's file in `src/features/campaign/levels/`. Levels are data (`LevelDef`); the shared `LevelRunner` plays lessons and scenarios (`setup.steps`), drills (`setup.spotFilter.pool`) and boss tables (the game's registered boss player). `tests/unit/campaign.test.ts` checks that every level can run from its data.

See `METHODOLOGY.md` for how every number on the site is computed.
