# Odds Lab: handoff for an AI agent

You are picking up **Odds Lab**, a free static website that teaches the probability behind casino games. It covers blackjack, Texas Hold'em, baccarat, roulette and craps, with lessons, drills, practice tables with fake chips, a campaign mode, an Explorer, a bankroll simulator and a placement check. There is no real money, and there are no accounts and no backend.

This file covers the current state, the rules you must follow, how to run and ship the project, how it's built, and what's still open. Read it fully before changing anything.

- **Owner:** Oliver (GitHub `oliver139-chinesemole`)
- **Local repo:** `/Users/oliverguo/odds-lab`
- **Repository (public):** https://github.com/oliver139-chinesemole/odds-lab
- **Live site (GitHub Pages):** https://oliver139-chinesemole.github.io/odds-lab/
- **State as of 2026-12-10:** Phases 1–10 plus the UI redesign ("Midnight Card Club") are on `main`, deployed, CI green. See `git log` for the latest commit.

---

## 1. Rules you must follow

These come from Oliver's specs and decisions. Don't break them without asking him first.

**Product rules**

1. No real-money features, deposits, ads, affiliate links or links to gambling operators.
2. No accounts, backend or analytics. Progress lives only in the browser (`localStorage` key `oddslab:v1`).
3. Don't change the star-grading rule: **stars come from the decision log only**, never from chips won or lost (`src/features/campaign/grading.ts`). Since 2026-12-11 (approved by Oliver) ★ also needs at least 50% of graded decisions right (`PASS_ACCURACY`); below that a run earns 0 stars and unlocks nothing. Levels with no graded decisions count as 100%.
4. No custom domain unless Oliver asks for one.
5. Keep the age gate, the footer notice and the Responsible Gambling page.
6. Don't invent facts. Never invent phone numbers for other countries. The US helpline (1-800-MY-RESET, checked against ncpgambling.org in December 2026) is the only number on the site.

**Engineering rules**

7. **Compute, don't copy.** Every probability, edge or EV shown on the site must come from an engine (exact enumeration or recursion, or a seeded Monte Carlo that shows its sample size and confidence interval). Never type in a number from a table.
8. **Tests before UI.** New math gets a unit test first.
9. **No `Math.random`.** All randomness goes through the seeded `mulberry32` in `src/core/rng.ts`; ESLint enforces this. Seeds are shown in the UI so any hand can be replayed.
10. **Every number in lesson or level text must be audited.** `tests/unit/content-audit.test.ts` scans lessons, quizzes, derivations and campaign levels for percentages, decimals, "1 in N" and comma-grouped counts. The entries live in one table per world, `tests/unit/audit/<world>.ts`. Each one needs an entry: `engine(...)` (recomputed and compared at the precision shown), `arith(...)` (worked out from other numbers in the same text) or `given('reason')`. Add the entry in the same change as the text, or the test fails.

**Git and GitHub rules**

11. Don't rewrite history or force-push without asking. The repo is public.
12. Commit only as `289581897+oliver139-chinesemole@users.noreply.github.com` (already set as the repo-local `user.email`). **Never** commit with Oliver's university email.
13. Keep the repo public, and don't rename it without asking.
14. Commit or push only when Oliver asks, or when that's clearly part of the task he gave you. A push to `main` deploys to the live site.
15. Don't build accessibility or performance regressions into anything: axe-core and the 360px phone checks are part of the test suite.

---

## 2. Setup and commands

On Oliver's laptop, Node comes from nvm and isn't on the default PATH. Prefix shell commands with:

```bash
export PATH="$HOME/.nvm/versions/node/v22.23.2/bin:$PATH"
```

Node 20.19+ or 22.12+ is required.

| Command                     | What it does                                                                                                                   |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `npm install`               | Install dependencies                                                                                                           |
| `npm run dev`               | Dev server at http://localhost:5173                                                                                            |
| `npm run build`             | Typecheck, then production build into `dist/` (base `/`)                                                                       |
| `npm run build:pages`       | GitHub Pages build: base `/odds-lab/`, a copy of `index.html` with its own preview tags in every route folder, plus `404.html` |
| `npm run preview`           | Serve `dist/`                                                                                                                  |
| `npm test`                  | Vitest unit tests (302 at handoff)                                                                                             |
| `npm run test:e2e`          | Playwright end-to-end tests (34 at handoff). Builds and serves the app on port 4173 first                                      |
| `npm run lint`              | ESLint                                                                                                                         |
| `npm run typecheck`         | TypeScript                                                                                                                     |
| `npm run format`            | Prettier (the whole repo must pass `npx prettier --check .`)                                                                   |
| `npm run gen:poker-grid`    | Regenerate the precomputed 169-hand Hold'em equity grid                                                                        |
| `npm run verify:pwa-update` | Build v1, install it, deploy v2, check the update notice and Reload. Overwrites `dist/`                                        |

Against the live site (9 smoke tests):

```bash
E2E_BASE_URL=https://oliver139-chinesemole.github.io/odds-lab/ npx playwright test -c playwright.live.config.ts
```

Before you call work done, run all of these: `npx prettier --check .`, `npx tsc -b`, `npm run lint`, `npm test` and `npm run test:e2e`.

---

## 3. Deploying

- A push to `main` runs two workflows:
  - `.github/workflows/deploy.yml`: unit tests first, then `BUILD_ID=$(git rev-parse --short HEAD) npm run build:pages`, then publish to Pages. A failing test blocks the deploy. The About page shows the build ID.
  - `.github/workflows/ci.yml`: lint, typecheck, unit tests and the full Playwright suite.
- **Pushing:** use HTTPS. The repo has a local credential helper (`!gh auth git-credential`) for `oliver139-chinesemole`. Oliver's SSH key authenticates as a **different** GitHub account (`Oliver1391`), so don't switch the remote to SSH. The `gh` token has the `workflow` scope.
- **After a push:**
  - Watch both runs with `gh run list` and `gh run watch <id> --exit-status`.
  - Then run the live smoke suite.
  - Expect a rare transient 503 from GitHub's CDN on a single asset right after a deploy. The live config retries once.

---

## 4. Tech stack and architecture

Vite 8, React 18, TypeScript (strict), React Router v6 (`createBrowserRouter` with `basename` from `import.meta.env.BASE_URL`), Tailwind 3 (colors are CSS-variable tokens for the dark and light themes), Recharts, KaTeX, Zustand with `persist` (one key), a Web Worker task registry, `vite-plugin-pwa` (service worker with prompt-style updates), Vitest, Playwright with `@axe-core/playwright`, ESLint and Prettier. TypeScript is pinned to 5.9 for `typescript-eslint`.

```
src/core/                  cards, seeded RNG, combinatorics (exact fractions), stats, formatting, Monte Carlo runner
src/games/<game>/          engine, probability, drills, lesson content (content.ts), components, tabs
src/games/poker/bots.ts    bot styles with explicit ranges, madeTier, representedRange, equityVsRanges
src/games/poker/data/      precomputed 169-hand grid (grid.json)
src/games/modules.ts       GAME_MODULES: per-game hub config incl. the house-edge banner
src/content/basics.ts      Probability Basics lessons
src/features/lessons/      lesson renderer, markdown, quizzes, DEMOS registry, LESSON_SETS
src/features/trainer/      DrillPlayer, spaced repetition, DRILL_POOLS / registerPools
src/features/campaign/     LevelRunner, StepsPlayer, grading.ts, Casino Night, BOSS_PLAYERS / DEAL_RENDERERS
src/features/campaign/levels/  one file per world (pure data); index.ts has WORLDS, isUnlocked, nextLevel
src/features/placement/    placement check questions and scoring
src/features/bankroll-sim/ bankroll simulator and BANKROLL_OPTIONS
src/workers/               one compute worker; heavy tasks registered in tasks.ts, called via runTask
src/pages/                 route components (lazy-loaded in App.tsx)
src/store/appStore.ts      the single persisted store + sanitizeProgress (validates everything loaded)
src/store/sessionLog.ts    ?debug=1 decision log (sessionStorage, only while on)
src/store/diagnostics.ts   current seed + prefilled "Report a problem" issue URL
src/seo.ts                 per-page titles/descriptions (usePageMeta), STATIC_META
scripts/pages-meta.ts      route list + metadata used to write per-route HTML for Pages
tests/unit, tests/e2e, tests/live
```

**Key behaviors to know**

- **Decision logs:** every graded choice produces a `DecisionLog` (`spot`, `choice`, `bestChoice`, `evLoss`, `timeMs`, `correct`). Producers call `emitDecision(onDecision, log)` from `src/store/sessionLog.ts`: the drill player, lesson steps, every table and Casino Night. Keep that pattern for new producers so the debug log sees them.
- **Poker grading:**
  - Unopened preflop pots are graded against simplified opening ranges.
  - Any spot facing a bet is graded by pot odds, using equity against the ranges the opponents represent. Each range is rebuilt from that opponent's actions with the same rules the bot plays by.
  - Equity against random hands is shown next to it for comparison.
  - A property test checks that each bot's real hand is always inside its rebuilt range. If you change bot behavior, change `preflopChoice` / `postflopLikelihood` together and keep that test passing.
- **Placement check (`/placement`):** suggests a start level per world (`SKIP_TO`). Levels open only if the learner presses "Open the suggested levels", which writes `progress.campaign.openedTo`. It never gives stars and never opens a boss.
- **Unlocks:** a level needs ≥1 star on each level in `unlock.requires`, or it must be opened by placement. Bosses also need `minWorldStars`.
- **Store:** helper functions in `appStore.ts` must be hoisted `function` declarations. Zustand hydrates synchronously during `create()`, and a `const` helper once caused silent progress loss. New persisted fields must be optional and validated in `sanitizeProgress`.

---

## 4b. The design system (redesign, December 2026)

- **Tokens:** `src/design/club.css`, active because `index.html` sets `data-design="club"`.
  - Old token names (`bg`, `surface`, `best`, `mistake`, `accent`…) plus `rail`, `goldFill`, `onAccent`, `pop1`–`pop4` and `world1`–`world3`.
  - World colors come from `data-world="<world id>"` on any wrapper.
  - Use Tailwind token classes, never raw hex (card and chip artwork excepted).
  - Table styles live in `src/design/club-tables.css`; page styles in `src/design/club-pages.css`.
- **Fonts:** Fredoka (headings) and Nunito (body) as Latin-only subsets via `src/design/fonts.css`, preloaded by a small plugin in `vite.config.ts`. Credits are in `docs/CREDITS.md`.
- **Ace** (`src/components/mascot/Ace.tsx`):
  - `mood`, `pose`, `size`, `animate`, `talking` and `world` props.
  - `AceAvatar` and `CoachBubble` in `Coach.tsx` are thin wrappers.
  - His lines live in `src/content/ace.ts` (numbers there need content-audit entries).
- **Motion:**
  - Name every animation class `anim-*`. The rule in `club.css` turns all of them off under reduced motion.
  - Animate only `transform` and `opacity` on HTML elements, or the whole `<svg>`. Animating groups inside an SVG, or `box-shadow`, repaints every frame and wrecked Lighthouse (Home fell to 70).
  - Infinite animations must stay on the compositor; one-off flourishes should stop after a few runs.
- **Spec §6 (required):**
  - Celebrate decisions, never winnings: a won hand looks exactly like a lost one.
  - No slot-machine effects, random rewards, currencies, timers or daily streaks.
  - No game styling, jokes or confetti on Responsible Gambling.
- **Screenshots:**
  - `scripts/redesign-screenshots.mjs`: style tile, against the dev server.
  - `scripts/before-after.mjs`: README before/after.
  - `scripts/screenshots.mjs`: README images.
  - Each blocks service workers so the offline toast stays out of the shots.

## 5. Recipes

**Add a campaign level**

1. Add an entry to the world's file in `src/features/campaign/levels/`. Levels are data (`LevelDef`).
2. To insert a level without re-locking anyone's progress, make it a side level: give it `requires: [previous]` and leave the next level's `requires` unchanged (see `pk-ranges`). Never edit an existing level's `requires` or `minWorldStars`.
3. Tiers: a level without `tier` is Beginner. An Intermediate or Advanced tier is a run of levels after the previous tier's boss: its first level `requires` that boss, and it ends with its own boss, which may need `minTierStars` (stars in that tier only). Each added tier can have a badge in the world's `tierBadges`. Lessons and scenarios outside Beginner grade at least 5 decisions.
4. Audit any numbers in its text in the world's table, `tests/unit/audit/<world>.ts` (`content-audit.test.ts` merges the tables and runs the checks).
5. `tests/unit/campaign.test.ts` checks that it can run from data alone, and the tier rules.
6. Run `npm run gen:levels`. Home and the header read generated level metadata (`levels/meta.generated.json`, via `levels/rules.ts`) so that level content loads only with the campaign pages; `tests/unit/level-meta.test.ts` fails when it is stale. Don't import `levels/index.ts` (the full content) from anything in the app shell.
7. A new drill pool goes in its game's pool list (`BASICS_POOLS`, `BACCARAT_POOLS`, …); `src/features/trainer/pools.ts` registers them all.

**Add a page**

1. Add the route to `src/App.tsx` (lazy import).
2. Add the page's meta to `STATIC_META` in `src/seo.ts` and call `usePageMeta` in the page.
3. Add the route to the `STATIC` list in `scripts/pages-meta.ts`, so Pages gets an `index.html` with its own preview tags.
4. Add the route to the route lists in `tests/e2e/a11y.spec.ts` and `tests/e2e/smoke.spec.ts`.

**Change lesson text with numbers:** compute each number from the engine, then add or adjust its audit entry.

**Add a bot style:** add a `BotProfile` to `BOT_PROFILES` in `src/games/poker/bots.ts`. `describeProfile` and the table's "How the opponents play" list pick it up automatically.

**Add heavy computation:** register a task in `src/workers/tasks.ts` and call it with `runTask`. Don't block the main thread.

---

## 6. Testing notes

- The axe sweep runs four times (both themes × reduced motion on/off). Its interactive-states check waits for one-off animations to finish before measuring contrast.

- **Service workers:** the main Playwright config uses `serviceWorkers: 'block'` so cached builds can't leak between tests. `tests/e2e/pwa.spec.ts` and the live suite allow them.
- **Phone-width checks:** these must emulate a phone (`isMobile: true`). Otherwise a phone's layout viewport widens and hides horizontal overflow.
- **Port 4173:** Playwright's web server runs `npm run build && npm run preview` on 4173 and reuses an existing server locally. Stop stale servers first (`lsof -ti:4173 | xargs kill`).
- **Base path:** after `npm run build:pages` or `verify:pwa-update`, `dist/` is built for `/odds-lab/`. Paths without that prefix then return 404 ("not under base") until you rebuild with `npm run build`. The e2e run rebuilds by itself.
- **Lighthouse:** use `npx lighthouse@13.8.0` with Playwright's Chrome for Testing (`~/Library/Caches/ms-playwright/chromium-1255/...`).
  - Simulated throttling counts the worker's startup as main-thread blocking time on `/blackjack`. That's a measurement artifact.
  - For returning visitors, run with a seeded `--user-data-dir` profile and `--disable-storage-reset`.
- **Link-preview validators:** opengraph.xyz and metatags.io only work in a real browser (drive them with Playwright). Plain fetches get rate-limited or a landing page.

---

## 7. Project history

| Commit    | Phase                        | Summary                                                                                              |
| --------- | ---------------------------- | ---------------------------------------------------------------------------------------------------- |
| `0d18d93` | 1. Foundation                | Core engine, layout, settings, age gate, responsible gambling                                        |
| `43e1bbe` | 2. Basics + Baccarat         | Probability Basics, baccarat, bankroll simulator, campaign framework, Worlds 0–1                     |
| `9837dc2` | 3. Blackjack                 | Rules engine, computed basic strategy, odds, train, play, World 2                                    |
| `454ea3e` | 4. Hold'em                   | Evaluator, odds tools, 169 grid, drills, bot table, World 3                                          |
| `83e247b` | 5. Roulette, craps, Explorer | Both games, Explorer, Progress, Worlds 4–6, Casino Night, certificate                                |
| `fa9a911` | 6. Polish                    | Accessibility, performance, copy review                                                              |
| `ea1d2de` | Follow-up                    | Replayable seeds at the poker, roulette and craps tables                                             |
| `d106d61` | 7. Deploy                    | GitHub Pages build, CI and deploy workflows, live smoke tests                                        |
| `ab397a7` | 8. Hardening                 | Short all-in rule (TDA 43), Basics boss phone test, error screen, 404 page, real 200s for deep links |
| `fb1e323` | 8. Follow-up                 | House-edge banner layout fix (returning-visitor LCP)                                                 |
| `73dd0ba` | 9. Sharing and offline       | Link previews, /privacy, Report-a-problem, helpline update, installable offline app                  |
| `caff343` | 10. Teaching quality         | Poker range grading, placement check, playtest kit + debug log, lesson-number audit                  |

Longer write-ups: `docs/BUILD_REPORT.md` (what was built, bugs found, design decisions) and `METHODOLOGY.md` (how every number is computed).

---

## 8. What's open

1. **Beginner playtests (Phase 10 item 3).**
   - Oliver runs 3–5 sessions himself using `docs/PLAYTEST.md`. Opening the site with `?debug=1` shows the decision log, which can be downloaded as JSON.
   - Findings go in as GitHub issues labeled `playtest` (the label exists), with severity in the title, e.g. `[playtest S1] …`.
   - When asked, fix the highest-severity, most common issues first. Treat confusing lesson text as a bug.
   - Don't change the star-grading rule because of a playtest without Oliver's explicit decision.
2. **Lighthouse was re-measured on 2026-12-11** (`node scripts/lighthouse.mjs <url> <routes> [--returning]`, median of 3).
   - First visit, on the live site: Home 99, Blackjack map 99, Craps map 99; hubs: blackjack 99, poker 99, baccarat 99, roulette 97, craps 99; accessibility 100 everywhere.
   - Returning visitor: 93–100.
   - Keep the page behind the age gate unrendered (see Layout.tsx). Rendering it is what pushed four hubs to 83–88 on first visits.
3. **Known simplifications** (documented in METHODOLOGY.md):
   - Bot calls after the flop only rule out hands that would have raised; they don't narrow the range further.
   - The bot ranges are a teaching model, not solver output.
   - The blackjack strategy model uses two standard approximations; its chart still matches the published 6-deck S17 DAS chart in every cell.
4. **Unused hosting config:** Vercel and Netlify config (`vercel.json`, `public/_redirects`) is still in the repo, but those hosts aren't used.

---

## 9. Where to look first

- `README.md`: overview, commands, deploy notes, quality results
- `METHODOLOGY.md`: the math behind every number and every grade
- `docs/BUILD_REPORT.md`: full build history, bugs and decisions
- `docs/PLAYTEST.md`: the playtest script
- `docs/REDESIGN.md`: the "Midnight Card Club" redesign: what changed, where it lives, its rules and checks
- `src/games/poker/bots.ts` and `src/games/poker/components/PokerTable.tsx`: the most recently changed logic
- `tests/unit/content-audit.test.ts`: read it before editing any lesson text
