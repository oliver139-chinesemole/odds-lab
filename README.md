# Odds Lab

[![CI](https://github.com/oliver139-chinesemole/odds-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/oliver139-chinesemole/odds-lab/actions/workflows/ci.yml)
[![Deploy](https://github.com/oliver139-chinesemole/odds-lab/actions/workflows/deploy.yml/badge.svg)](https://github.com/oliver139-chinesemole/odds-lab/actions/workflows/deploy.yml)

**▶ [Open the live site](https://oliver139-chinesemole.github.io/odds-lab/)** · [Repository](https://github.com/oliver139-chinesemole/odds-lab)

A free, static website that teaches how blackjack, Texas Hold'em, baccarat, roulette and craps work through the math behind them: rules, probabilities, best decisions (by expected value) and practice with fake chips. No real money, no accounts, no backend. Progress is stored in the browser under one key (`oddslab:v1`).

| Campaign map                                             | Every decision graded by EV                                                                              | What to expect over an evening                                              |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| ![Blackjack world map with stars](docs/img/campaign.png) | ![A blackjack drill showing the best play and the EV cost of a mistake](docs/img/blackjack-feedback.png) | ![Fan chart of 1,000 simulated evenings at baccarat](docs/img/bankroll.png) |

## Design

In December 2026 the site was redesigned as a warm, colorful "card club" game, with **Ace** (a friendly poker chip in a dealer's visor) as the guide. It got:

- an illustrated campaign map
- a felt table with printed rules
- decision feedback that slides up with a sound
- stars that pop in on the results screen

It still teaches the same math in the same way. Rewards celebrate good decisions, never winnings, and the honest parts (luck vs skill, house edges, the bankroll simulator) are bigger than before. Animations turn off with the reduced-motion setting.

| Before                                                 | After                                                |
| ------------------------------------------------------ | ---------------------------------------------------- |
| ![Home before the redesign](docs/img/before/home.png)  | ![Home after the redesign](docs/img/after/home.png)  |
| ![World map before](docs/img/before/map.png)           | ![World map after](docs/img/after/map.png)           |
| ![Drill feedback before](docs/img/before/feedback.png) | ![Drill feedback after](docs/img/after/feedback.png) |

The approved style tile (colors, type, Ace's moods and poses, map nodes, a table corner) and the mocked screens are in [`docs/img/redesign/`](docs/img/redesign/). Run `npx vite`, then open `/styleguide` (development only; it isn't in the production build). The full write-up (what changed, where it lives, the rules it keeps, how it was checked) is [docs/REDESIGN.md](docs/REDESIGN.md). Fonts and libraries are credited in [docs/CREDITS.md](docs/CREDITS.md).

## How the numbers are verified

Every probability on the site comes from the game engines, not from typed-in tables. Exact values come from enumeration or recursion; simulated values always show their sample size and 95% confidence interval. The build spec's reference values (all ten poker hand counts, baccarat to 4 decimals, dealer bust rates for S17 and H17, roulette and craps house edges, and more) are reproduced by **323 unit tests** (including an audit of every number in the lesson text), and **38 end-to-end tests** cover keyboard-only play at phone width, accessibility (axe-core), persistence and offline use. Details for every number: [METHODOLOGY.md](METHODOLOGY.md). How the site was built: [docs/BUILD_REPORT.md](docs/BUILD_REPORT.md).

The site name is a single constant: `SITE_NAME` in `src/config.ts`.

## Run

Requires Node 20.19+ or 22.12+.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + production build into dist/
npm run preview    # serve the production build
```

**GitHub Pages (the live site):** every push to `main` runs `.github/workflows/deploy.yml`: lint, typecheck and unit tests first, then `npm run build:pages` (builds with `BASE_PATH=/odds-lab/`, writes an `index.html` with its own link-preview tags into every route's folder, and adds a `404.html` fallback) and publishes `dist/`. A failing test blocks the deploy. To check the live site afterwards:

```bash
E2E_BASE_URL=https://oliver139-chinesemole.github.io/odds-lab/ npx playwright test -c playwright.live.config.ts
```

**Offline and updates:** the site installs as an app (web manifest + service worker) and works offline after the first visit. When a new version is deployed, installed copies show a "new version" notice and reload when the user taps Reload. `npm run verify:pwa-update` checks this end to end (build v1, install, deploy v2, reload).

The app also deploys to any other static host from `dist/` (built with the default base `/`). SPA fallbacks are included for Netlify (`public/_redirects`) and Vercel (`vercel.json`):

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

The end-to-end suite includes an accessibility audit (axe-core, WCAG 2.1 A/AA, both themes with reduced motion on and off, 34 routes including every world's map, plus interactive states such as dialogs, drills and mid-hand tables) and a check that no page scrolls sideways on a 360px phone.

## Quality results (last run)

| Check                                                                   | Result                                                                                             |
| ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Unit tests (Vitest)                                                     | 323 passing, including every §11 reference value and every number in lesson text                   |
| End-to-end (Playwright)                                                 | 38 passing; the five game-world bosses and Casino Night are played at 360px with the keyboard only |
| axe-core                                                                | No serious or critical violations, both themes, reduced motion on and off                          |
| Lighthouse, returning visitor (Home, Blackjack map, 5 game hubs)        | Performance 93–99, Accessibility 100 (after the redesign)                                          |
| Lighthouse, first visit (Home, 2 maps, 5 hubs; median of 3, 2026-12-11) | Performance 97–99, Accessibility 100 (`node scripts/lighthouse.mjs <url> <routes>`)                |

## Regenerate precomputed data

```bash
npm run gen:poker-grid   # writes src/games/poker/data/*.json (Hold'em 169-hand equity grid)
node scripts/screenshots.mjs http://localhost:4173   # README screenshots (run `npm run preview` first)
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

### Playtests

`docs/PLAYTEST.md` is the script for testing with beginners. Open any page with `?debug=1` to show a decision log of every graded choice in that tab (stored in `sessionStorage` only); `?debug=0` turns it off and erases it.
