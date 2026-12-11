# Odds Lab: Build Report

A record of how Odds Lab was built from the 13-section spec ("Odds Lab: Build Spec for a Casino-Game Probability Trainer") on 2026-12-10. It covers what exists, how it was checked, what broke along the way, and what's still open.

- **Repository:** https://github.com/oliver139-chinesemole/odds-lab
- **Live site:** https://oliver139-chinesemole.github.io/odds-lab/ (GitHub Pages, deployed from `main` by GitHub Actions)
- **Status:** the six build phases plus follow-up Phases 7–10 and the UI redesign are complete, except the part of Phase 10 that needs real people: running the playtests and fixing what they find.
- **Tests:** 323 unit tests (Vitest) and 38 end-to-end tests (Playwright), all passing, plus a 9-test smoke suite against the live site

---

## 1. How to run it

Requires Node 20.19+ or 22.12+. (Local machine only: on the original development laptop Node came from nvm and wasn't on the default PATH, so commands were prefixed with `export PATH="$HOME/.nvm/versions/node/v22.23.2/bin:$PATH"`.)

| Command                              | What it does                                               |
| ------------------------------------ | ---------------------------------------------------------- |
| `npm install`                        | Install dependencies                                       |
| `npm run dev`                        | Dev server at http://localhost:5173                        |
| `npm run build`                      | Typecheck and build into `dist/`                           |
| `npm run preview`                    | Serve the production build                                 |
| `npm test`                           | Unit tests                                                 |
| `npm run test:e2e`                   | End-to-end tests (builds and serves the app first)         |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript                                        |
| `npm run gen:poker-grid`             | Regenerate the precomputed 169-hand poker equity grid      |
| `npm run build:pages`                | Build for GitHub Pages (`/odds-lab/` base, per-route HTML) |
| `npm run verify:pwa-update`          | Check that a new deploy reaches an installed copy          |

---

## 2. Commit history

| Commit    | Phase                        | Summary                                                                                                  |
| --------- | ---------------------------- | -------------------------------------------------------------------------------------------------------- |
| `0d18d93` | 1. Foundation                | Core engine, layout, routing, settings, age gate, footer, responsible-gambling and about pages, glossary |
| `43e1bbe` | 2. Basics + Baccarat         | Probability Basics module, full baccarat module, bankroll simulator, campaign framework, Worlds 0–1      |
| `9837dc2` | 3. Blackjack                 | Rules engine, computed basic strategy, odds tools, training, play table, World 2 (15 levels)             |
| `454ea3e` | 4. Poker                     | Hand evaluator, odds tools, 169-hand grid, drills, bot table, World 3 (15 levels)                        |
| `83e247b` | 5. Roulette, craps, explorer | Both games, betting-system debunker, Explorer, Progress, Worlds 4–6, Casino Night, certificate           |
| `fa9a911` | 6. Polish                    | Accessibility fixes, performance fixes, copy review, formatting                                          |
| `ea1d2de` | Follow-up                    | Replayable hand/session seeds shown at the poker, roulette and craps tables                              |
| `d106d61` | 7. Deploy                    | GitHub Pages sub-path build, CI and deploy workflows, live smoke tests, README screenshots               |
| `ab397a7` | 8. Hardening                 | Short all-in rule, Basics boss phone test, error screen and 404 page, real 200s for deep links           |
| `fb1e323` | 8. Follow-up                 | House-edge banner layout fix for returning-visitor LCP                                                   |
| `73dd0ba` | 9. Sharing and offline       | Link previews, privacy page, Report-a-problem link, helpline update, installable offline app             |
| `caff343` | 10. Teaching quality         | Poker ranges for grading, placement check, playtest script and debug log, lesson-number audit            |
| (next)    | Redesign                     | "Midnight Card Club" look, Ace the mascot, illustrated map, tables, sounds; no math or grading changes   |

---

## 3. Tech stack

As the spec required: Vite + React 18 + TypeScript (strict), React Router v6, Tailwind CSS, Recharts, KaTeX (`react-katex`), Zustand, Web Workers, Vitest, Playwright, ESLint and Prettier.

Runtime dependencies are limited to `react`, `react-dom`, `react-router-dom`, `recharts`, `katex`, `react-katex` and `zustand`. No database, authentication, UI component library or state-machine library.

Additions beyond the spec, all dev-only: `tsx` (runs the grid generator and Pages scripts), `@axe-core/playwright` (accessibility audit), `jsdom`, and `vite-plugin-pwa` + `workbox-window` (service worker for offline use, Phase 9). TypeScript is pinned to 5.9 because `typescript-eslint` doesn't support TypeScript 7 yet.

---

## 4. What was built, phase by phase

### Phase 1: Foundation

- **`src/core/`** (pure TypeScript, no React):
  - `cards.ts`: deck and shoe creation, cut-card penetration, card names ("Ace of spades").
  - `rng.ts`: seeded `mulberry32` PRNG, Fisher–Yates shuffle, seed display ("Hand #4F2A9C01").
  - `combinatorics.ts`: BigInt `nCr`, exact fractions.
  - `stats.ts`: mean, variance, Wilson 95% confidence intervals.
  - `format.ts`: probability as %, "1 in N" and odds against; EV in units and per $100.
  - `simulate.ts`: generic Monte Carlo runner with progress and cancellation.
- **One compute worker** (`src/workers/`): every heavy task runs off the main thread, with progress reporting and cancellation by terminating the worker.
- **One persisted store** under the single localStorage key `oddslab:v1`. Every field is validated on load and on import, because both come from outside the app.
- **Determinism:** an ESLint rule bans `Math.random`, so all randomness goes through the seeded RNG.
- **Layout:** sticky header and navigation, a settings dialog (odds format, theme, animation speed, reduced motion, sound, four-color deck, default blackjack rules), a screen-reader live region, and the footer notice on every page.
- **Age gate:** two equally weighted choices, with the answer stored only on the device.
- **Pages:** `/responsible-gambling` (warning signs, the US National Problem Gambling Helpline, ncpgambling.org, and a note to contact local helplines outside the US) and `/about`. The spec named 1-800-GAMBLER; in Phase 9 the page was updated to NCPG's current number, 1-800-MY-RESET (see §9.4 of the next-steps plan).
- **Shared components:** SVG `PlayingCard` (original artwork), `Chip`, `ProbabilityBar`, `MathPanel` (KaTeX), glossary tooltips.
- **CI:** GitHub Actions running lint, typecheck and unit tests.

### Phase 2: Probability Basics, baccarat, bankroll simulator, campaign

- **Lesson framework:**
  - Lessons are pure data: a demo, a body in a small markdown format (with inline math and glossary links), a derivation, and a quiz.
  - Order on the page: demo first, explanation second, then the math, then a 3–5 question quiz.
- **Probability Basics:** 8 lessons, each with an interactive demo:
  - coin flips converging
  - the 6×6 dice grid
  - card draws without replacement
  - a combinations calculator
  - an EV builder
  - a house-edge comparison
  - variance in 1,000 sessions
  - the law of large numbers
  - gambler's fallacy with 3M simulated spins
- **Baccarat:**
  - Full tableau engine.
  - Exact outcome probabilities by enumerating every card sequence from a 1-, 6- or 8-deck shoe.
  - Pair side bets.
  - A 1M-hand simulation that checks the exact numbers.
  - A scoreboard-myths simulation over 10,000 shoes.
  - Tableau and scoring drills.
  - A play table that grades every bet against Banker.
- **Bankroll simulator** (`/bankroll`): 1,000 simulated evenings drawn as a fan chart (5th–95th percentile bands, median and sample paths), plus chance of ending ahead, chance of going broke, and the analytic expected loss.
- **Generic drill player:**
  - Keyboard shortcuts, an optional dealer timer, hints, and EV-loss feedback.
  - Spaced repetition: missed spots come back more often.
- **Campaign framework:**
  - The `LevelDef` schema from the spec, implemented exactly, plus two documented extensions: `steps` and `table`.
  - One `LevelRunner` runs every level: coach intro → budget and loss limit (if any) → play → results.
  - Star grading uses only the decision log. Results show "Result: −40 chips (bad luck) · Decision quality: 96%" side by side.
  - Original coach mascot "Ace"; unlocks, mastery badges and a "Weak spot" drill.
  - Worlds 0 (Basics, 6 levels) and 1 (Baccarat, 6 levels).
- **Progress dashboard:** campaign stars, lessons, quiz scores, drill accuracy over time, weakest spots and practice results, with JSON export/import and a reset that asks for confirmation.

### Phase 3: Blackjack

- **Rules engine:** configurable decks, S17/H17, DAS, double restrictions, re-splits (to 2–4 hands), re-split aces, hitting split aces, late surrender, 3:2 or 6:5 payouts, dealer peek or no peek, insurance, and 1–3 seats.
- **Dealer outcome table:** exact recursion over the remaining shoe, or the infinite-deck approximation (labeled), shown as a heat map with the bust column highlighted.
- **Basic strategy is generated, not copied:**
  - For every upcard and every two-card hand, the engine computes the EV of hit, stand, double, split and surrender under the selected rules.
  - Each chart cell weights the two-card hands that make it by how likely they are to be dealt.
  - Clicking a cell shows every action's EV and a plain-language reason.
  - The table takes about 0.7 s to compute, so it runs in the worker and is cached per rule set.
- **House edge by rule set:** shown two ways, as computed by the strategy model and as simulated (1M hands with a CI). The exact cost of 6:5 payouts is shown next to them.
- **Lessons and demos:** guided round, hand values, dealer rules, why the upcard matters, insurance EV, hand signals and etiquette, and card counting. The counting lesson simulates results by Hi-Lo true count and covers casinos banning counters, with no promotion.
- **Train:** all hands / hard / soft / pairs / weak spots, graded against the computed strategy for the active rules.
- **Play:**
  - 1–3 hands with fake chips and an optional overlay showing bust chance and EVs.
  - A per-decision toast, e.g. "✗ Basic strategy says Stand: Hit costs you 0.04 units here".
  - Insurance and side bets are graded too.
  - Session summary.
- **World 2 (15 levels):** includes a rules-placard choice, hand signals, bad table advice, bankroll and stop-loss, and the "Friday Night Table" boss with a dealer timer, distractions and no overlay.

### Phase 4: Texas Hold'em

- **Evaluator:**
  - A bitmask 5–7 card evaluator that needs no lookup tables, at about 13M seven-card hands per second.
  - Ties and kickers compare exactly.
- **Odds tools:**
  - Exact starting-hand probabilities.
  - A 169-hand grid of equity against 1–9 random opponents, precomputed by `scripts/gen-poker-grid.ts` (30,000 deals per cell, ±0.57% at most).
  - Outs calculator: exact turn and river odds, including runner-runner draws, next to the rule of 2 and 4.
  - Equity calculator: exact when there are 2M or fewer boards to check, Monte Carlo with a CI otherwise. Supports ranges like `QQ+, AKs, ATs+`.
- **Strategy:**
  - Pot-odds and EV-of-call calculator.
  - Simplified opening ranges by position, clearly labeled as simplified.
  - "Why poker is different" (rake, variance, skill edge) and the math of a bluff.
- **Train:** Which hand wins?, Count the outs, Call or fold? (exact equity against top pair), and Estimate your equity.
- **Play:**
  - A no-limit hold'em engine with blinds, minimum raises, all-ins and side pots.
  - Heads-up or 6-max against four visible rule-based bot styles: rock, shark, maniac and calling station.
  - Live equity / pot-odds overlay and a post-hand review.
- **World 3 (15 levels):** ends with a 6-max boss of 30 hands. Campaign tables rebuy you after busting, so stars never depend on luck.

### Phase 5: Roulette, craps, Explorer, Casino Night

- **Roulette:**
  - Every bet type on European and American wheels, with exact edges.
  - Betting-system debunker: Martingale, Fibonacci, D'Alembert and flat betting over 10,000 sessions.
  - Gambler's-fallacy lesson and a full betting-layout table.
- **Craps:**
  - Exact house edges for pass, don't pass, come, odds, place, field, big 6/8, hard ways and one-roll props.
  - A narrated round and a simulated table that grades every bet by its edge.
- **Explorer** (`/explorer`): poker outs, equity, pot odds, blackjack bust chance, dice sums, roulette bets and craps bets. The inputs live in the URL, so a link reproduces the exact calculation.
- **Worlds 4 (Roulette, 5 levels) and 5 (Craps, 6 levels).**
- **World 6: Casino Night:**
  - Six tables to choose from, with the choice graded by each table's computed edge.
  - Up to three sessions on one budget, with a loss limit that carries across sessions.
  - Completing it unlocks a printable **Odds Lab Graduate certificate** (`/certificate`) showing your stats.

### Phase 6: Polish

- **Accessibility:** an axe-core audit across 25 routes (26 after the Privacy page was added) in both themes plus interactive states (dialogs, drills, mid-hand tables, lesson levels). All serious issues found were fixed (details in §6).
- **Performance:** Lighthouse on the five game hubs now scores 96–100 for performance and 100 for accessibility (details in §6).
- **Copy review:** searched for "win big", "guaranteed" and "beat the casino". The only matches were inside debunking text; they were reworded anyway.
- **Formatting:** Prettier applied across the codebase.

### Phase 7: Deploy to GitHub Pages

- Public repo `oliver139-chinesemole/odds-lab`. Commits use the GitHub noreply address.
- `ci.yml` runs lint, typecheck, unit tests and the Playwright suite on every push. `deploy.yml` runs the unit tests first, then builds with `BASE_PATH=/odds-lab/` and publishes; a failing test blocks the deploy.
- Deep links work: the build writes a copy of `index.html` into each route's folder (103 routes), so `/odds-lab/blackjack/strategy/` answers HTTP 200, and `404.html` covers anything else.
- `tests/live/live.spec.ts` (6 tests) runs against the deployed site: age gate, deep link and reload, an Explorer share link, the poker grid, a 1M-hand worker simulation, and progress surviving a reload. It also fails on any asset 4xx.

### Phase 8: Hardening

- **Short all-in raises** no longer reopen betting for players who already acted (TDA Rule 43), with unit tests.
- **Basics boss** is played at 360px with the keyboard only in an e2e test; step changes now move focus to the new step.
- **Lighthouse for returning visitors** (seeded profile, age gate already passed, simulated mobile throttling): performance 97–98 and accessibility 100 on all five game hubs.
- **Errors:** an error boundary at the root and on every route shows "Something went wrong" with Reload and a prefilled "Report this" link. Unknown paths show an in-app 404 page with the footer.

### Phase 9: Sharing, privacy and offline use

- **Link previews:** every route has its own title and description, both in the browser tab (set at runtime) and in the static HTML that link-preview crawlers read (written per route by `scripts/pages-routes.ts`). Open Graph and Twitter tags point at a 1200×630 `og-image.png`.
- **Privacy page** (`/privacy`): no accounts, tracking or analytics; what's stored locally and how to export or erase it; what GitHub Pages logs.
- **Report a problem** in the footer and on the error screen opens a prefilled GitHub issue (page, replay seed if any, browser, error). An issue template is in `.github/ISSUE_TEMPLATE/bug.md`.
- **Help resources re-checked in December 2026** against ncpgambling.org: the National Problem Gambling Helpline is now 1-800-MY-RESET (call, text or chat); the older 1-800-522-4700 still works. A note says the helpline isn't an emergency service (911 or 988).
- **Installable and offline:** a web manifest and icons, and a service worker (`vite-plugin-pwa`) that precaches the app (about 2 MB) so Train mode, the campaign and the odds tools work offline. When a new version is deployed, installed copies show "A new version of Odds Lab is available" and reload only when the user taps Reload. The About page shows the build's commit hash.
  - `tests/e2e/pwa.spec.ts` checks the manifest and icons, then goes offline at 360px and runs a blackjack drill, a campaign lesson and the poker grid.
  - `npm run verify:pwa-update` builds v1, installs it, deploys v2 on the same server and checks the notice appears and that Reload lands on v2.

### Phase 10: Teaching quality

- **Poker calls are graded against the ranges the bots really play.** Each bot style now has explicit ranges: the share of hands it opens, re-raises and calls a raise with, the weakest made hand it bets and raises with after the flop, and a bluff frequency. The bots follow those rules exactly, and the grader rebuilds each opponent's range from its actions this hand with the same rules. The table overlay and the hand review show equity against those ranges (used for the grade) next to equity against random hands, and say what the bettor's action means ("Sasha bets with top pair or better, and bluffs 15% of the time"). "How the opponents play" under the table lists every rule.
  - A property test plays 150 bot-only hands and checks over 3,000 times that each bot's real hand is inside the range it is graded against.
  - Example: K♥Q♦ on K♠9♦8♥ wins about 84% against a random hand but about 24% against Rocky's bet (Rocky never bluffs), so calling 4 into 4 is graded as a fold.
  - New lesson level **What a bet tells you** (`pk-ranges`) teaches the difference. It sits after "Bot play styles" as a side level, so nobody's progress is re-locked.
  - The "Call or fold?" drill already graded against a known hand (the opponent shows top pair), not random hands, so it didn't change.
- **Placement check** (`/placement`, linked from Home for new visitors and from the Campaign page): ten questions, about two minutes. Every correct answer is computed from an engine. It suggests a starting level per world. Only if the learner chooses "Open the suggested levels" does it open the levels up to that start. It never gives stars, never opens a boss, and never locks anything.
- **Playtest kit:** `docs/PLAYTEST.md` (tasks, what to watch, questions to ask, how to file issues), and a hidden `?debug=1` decision log. It shows every graded decision in the tab (page, spot, choice, best choice, EV lost, time, seed) with Copy and Download JSON. It's stored in `sessionStorage` only while switched on, and the privacy page says so.
- **Content audit** (`tests/unit/content-audit.test.ts`): every percentage, decimal, "1 in N" and large count in lesson text, quizzes, derivations and campaign levels (193 numbers across 51 lessons and levels) is either recomputed from its engine and compared at the precision shown, worked out from other numbers in the same text, or marked as a given input with a reason. A new number with no audit entry fails the test. It found three wrong numbers, now fixed: (18/37)^10 is 0.0743%, not 0.0739%; the chance of missing a 9-out draw twice is 0.6503, not 0.6497; and dealer bust rates for 4–6 are "about 40% to 42%", not "about 40%".

### Redesign: "Midnight Card Club"

Oliver's feedback was that the site was "too white/black" and not somewhere you'd want to stay. The redesign spec asked for the feel of a polished mobile game without imitating gambling design. It changed how the site looks and feels, and nothing in the math, grading or game logic.

**Process**

- A dev-only style tile (`/styleguide`) and four mocked screens were built from the real components with real engine data. They were screenshotted at phone and desktop sizes in both themes (`docs/img/redesign/`).
- Oliver asked for "more cute and brighter… all of those". A second round brightened the palette, made Ace cuter and added premium touches (gold-gradient buttons with a sheen, gold-foil borders, a ribbon banner, a stitched rail). Oliver approved it.
- The rollout was then split three ways: foundation, Home, campaign map, level runner and feedback in the main session; the game tables and the content pages in two parallel helpers with strictly separate files.

**What changed**

- **Look:**
  - Twilight-violet and sunny-cream themes, kept as tokens with the old names, so every component picked them up.
  - Per-world color sets, set with `data-world`.
  - Fredoka and Nunito fonts, self-hosted as Latin-only subsets, preloaded and precached for offline use (68.8 KB together).
- **Ace:** one SVG character built from parts, with 8 moods, 6 poses and a visor in the current world's color.
  - He appears in the Home hero, the level-intro dialogue, drill and lesson feedback, the results screen, loading states, the 404 page and empty states.
  - On Responsible Gambling he appears only in a calm, supportive pose.
  - Visors unlock with each world's mastery badge and are chosen on Progress (the one new persisted field, `aceStyle`, is validated in `sanitizeProgress`).
- **Shell:** a blurred header with the player badge (★ total and a rank computed from stars), a phone tab bar (Home, Campaign, Practice, Explorer, Progress), a new Practice page, and page transitions where the browser supports them.
- **Campaign:**
  - An illustrated winding map: chip nodes, a gold ribbon on the current level, Ace standing beside it and walking to the next level after a clear.
  - Level intros as Ace's paged dialogue; results with stars popping in, a decision-quality ring, and luck vs skill side by side (bigger than before).
  - Confetti only for a new ★★★ or a boss clear.
- **Tables:**
  - Textured felt, a stitched walnut rail, and printed felt text computed from the rules or engine constants.
  - New card faces and backs, 3D-looking chips, a roulette wheel that turns to the pocket the engine already chose, and dice that tumble onto the engine's roll.
- **Pages:** world-colored lesson headers, demo "lab stations", flip-card quizzes, Explorer tool cards that count up, a Bankroll chart in the new palette, a Progress trophy room, and a gold-sealed certificate (still black-ink when printed).
- **Sound:** a synthesized set (card flick, chip clack, correct chime, a soft "bonk", star pop, level clear) with no audio files, plus a 10 ms vibration on correct decisions. All of it stays behind the existing sound setting.

**Kept honest (spec §6)**

- A winning hand looks exactly like a losing one. The tables fork removed the green/red result coloring in four places.
- There are no slot-machine effects, random rewards, currencies, timers or daily streaks; the decision streak is for the session only.
- The age gate's two choices keep equal weight.

**Checks**

- **Contrast:** every text/background pair is at least 4.5:1 in both themes (lowest: gold text on cream 4.83, white on felt 4.71). The style tile computes these from the live CSS.
- **Accessibility:** axe finds no serious or critical violations on 34 routes (including every world's map) in both themes with reduced motion on and off, plus the interactive states.
- **Lighthouse, returning visitor:** Home 96, the Blackjack map 99, and the game hubs 96, 96, 96, 93 and 94 (blackjack, poker, baccarat, roulette, craps); accessibility 100 everywhere.
- **Bundle:** gzipped JavaScript went up 28.0 KB (budget 45) and fonts 67.2 KB (budget 150). Confetti is a separate 4.1 KB chunk loaded on use. No style-tile code ships.

**Finishing the redesign (2026-12-11)**

- Ace now walks along the road between levels, with transform-only keyframes on the same curve the road is drawn with.
- All seven worlds have their own static map scenery.
- The playtest kit fits the new UI and adds a free-play task and questions about wanting to stay.
- First visits were re-measured. That exposed the age-gate problem (problem 6 below), and the fix brought every measured page to 97–99.

**Problems found and fixed**

1. **Endless animations wrecked performance.** Home scored 70 with 10.2 s of blocking time.
   - Cause: Ace's bob and blink animated groups inside the SVG, and the button glow animated `box-shadow`. Both repaint on the main thread every frame, and Lighthouse's 4× CPU slowdown turns those frames into long tasks. With reduced motion the same page scored 99.
   - Fix: the bob moves the whole `<svg>` (a compositor transform); the blink steps instead of tweening, so it repaints only when it happens; the wave and sparkles play a few times and stop; the glow is a separate ring animating only transform and opacity.
   - Result: 93–99 with full motion.
2. **The player badge's spoken name didn't contain its visible text** (WCAG 2.5.3). The name is now the visible text plus hidden words.
3. **Light suit colors in the card picker fell below 4.5:1** on the brighter violet. The dark-theme variants were lightened.
4. **The gold buttons' hover sheen escaped onto the page.** Most buttons carry `btn-primary` without `btn`, so they never got the clipping rule. The sheen is now part of the button's background, so nothing needs clipping.
5. **An axe check failed now and then** because it measured a feedback card in the middle of its 320 ms fade-in. The check now waits for one-off animations to finish.
6. **First visits to four game hubs scored 83–88.** The page behind the age gate (inert and covered) still rendered, so a hub's Learn tab fetched charts and KaTeX in the same render. Lighthouse counted those downloads against the age gate's first paint. The page now renders only after the visitor answers: first visits score 97–99.

---

## 5. Verification

### Spec §11 reference values (each one is a unit test)

| Quantity                                   | Spec                                                                             | Result                                    |
| ------------------------------------------ | -------------------------------------------------------------------------------- | ----------------------------------------- |
| Poker 5-card counts (royal … high card)    | 4 / 36 / 624 / 3,744 / 5,108 / 10,200 / 54,912 / 123,552 / 1,098,240 / 1,302,540 | Exact, by evaluating all 2,598,960 hands  |
| Pocket pair / specific pair / suited       | 5.88% / 0.452% / 23.53%                                                          | ✓                                         |
| Flush draw / open-ended draw, flop → river | 34.97% / 31.45%                                                                  | ✓ (formula and exact enumeration agree)   |
| Baccarat Banker / Player / Tie             | 45.8597% / 44.6247% / 9.5156%                                                    | ✓ to 4 decimals                           |
| Baccarat edges                             | 1.0579% / 1.2351% / 14.3596%                                                     | ✓ to 4 decimals                           |
| Blackjack natural, 1 / 6 / 8 decks         | 4.827% / 4.749% / 4.745%                                                         | ✓                                         |
| Dealer bust by upcard, S17 and H17         | 20 values                                                                        | ✓ every one, to 0.1%                      |
| Basic-strategy sanity checks               | 7 spots                                                                          | ✓ (plus 11 more tested)                   |
| Blackjack edge, 6D S17 DAS, simulated      | CI overlaps 0.4–0.5%                                                             | ✓ (2M hands; computed model gives 0.405%) |
| Roulette European / American / five-number | 2.70% / 5.26% / 7.89%                                                            | ✓ exact fractions                         |
| Craps pass / don't pass                    | 7/495 / 3/220                                                                    | ✓ exact fractions                         |
| P(two dice sum to 7)                       | 16.67%                                                                           | ✓                                         |

### Phase acceptance criteria

| Phase | Criterion                                                                                                     | Result                                             |
| ----- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| 1     | Build succeeds, core tests pass, seeded shuffle reproducible, age gate and footer on every page               | ✓                                                  |
| 2     | Campaign criteria for Worlds 0–1; baccarat matches §11 to 4 decimals; 1M-hand sim within CI                   | ✓ (1M hands in about 0.15 s; target was under 3 s) |
| 3     | §11 blackjack values, strategy sanity checks, split/double/surrender settlement tests, 10 hands keyboard-only | ✓                                                  |
| 4     | Exact enumeration of all counts; category-boundary tests; AA vs KK ≈ 81–82%; flop equity under 2 s            | ✓ (flop equity: 990 boards, milliseconds)          |
| 5     | §11 roulette and craps values; progress survives reloads and cleared or corrupt storage                       | ✓                                                  |
| 6     | axe-core has no serious violations; Lighthouse targets; copy review; 360px QA                                 | ✓                                                  |

### Campaign criteria (§7.6)

| Criterion                                                            | Result                                                                                                                                                |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Any level can be built from data alone                               | ✓ (a test checks all 54 levels against the real pools, demos and boss players)                                                                        |
| Seeded lesson deals are identical every time                         | ✓                                                                                                                                                     |
| Perfect decisions with a chip loss still earn ★★                     | ✓                                                                                                                                                     |
| Campaign progress stored under `oddslab:v1` and shown on `/progress` | ✓                                                                                                                                                     |
| Every boss is playable at 360px with the keyboard only               | ✓ for the five game-world bosses and Casino Night (end-to-end tests). The Basics boss is a chain of question screens and has no dedicated phone test. |

### Other checks

- Every EV number written into a campaign scenario (blackjack advice spots, insurance, rule placards, roulette wheels, craps props, the baccarat Tie) is checked against its engine, so the level data can't drift from the math.
- Lesson claims are backed by simulation. For example, "a run of 6+ of one color is very likely in 200 spins" was confirmed over 5,000 sessions.
- The betting-system simulator's loss per unit wagered stays near the house edge (unit-tested).

---

## 6. Bugs found and fixed along the way

1. **Saved progress was silently lost on reload.**
   - Cause: the store loads saved data while it is still being created, and one helper was a `const` defined further down the file. It wasn't initialized yet, so loading failed silently, and the next save overwrote the real data with defaults.
   - Found by: a persistence test.
   - Fix: hoisted function declarations, plus tests for reload, cleared storage and corrupt storage.
2. **Pages overflowed sideways on phones.**
   - Cause: wide tables sat inside grid items without `min-w-0`.
   - Why it was missed: the first 360px test didn't emulate a real phone. A phone widens its layout viewport to fit overflowing content, which hid the overflow from the test.
   - Fix: added `min-w-0`, and the test now emulates a phone and checks the viewport width.
3. **Layout shifts.**
   - Causes: the footer started in view and got pushed down by lazy content; the house-edge banner flashed "Computing…"; and the browser re-laid out the age-gate `<dialog>` about 230 ms after load.
   - Fix: `<main>` gets at least a full viewport of height, synchronous edges render on the first paint, and the age gate became a fixed overlay with the page behind it made inert.
4. **Accessibility violations** found by axe:
   - Visible text missing from accessible names (strategy chart cells, card picker).
   - Low contrast in the heat maps. Colors are now mixed in JS, with black or white text chosen so it always reaches 4.5:1.
   - The clubs green in the light theme.
5. **The poker evaluator only just met the speed target.** The first version ran about 5.5M hands/s. It was rewritten to read pairs, trips and quads straight from the suit bitmasks, which gave about 13M/s.
6. **A simulation test failed on one seed.** It was a 2.2σ draw, which a 95% interval produces about 1 time in 20, not a bias. I checked five seeds at 4M hands (all |z| < 1.1) before changing the seed, and documented why.
7. **The poker boss made stars depend on luck:** busting early made the level impossible to finish. Campaign tables now rebuy you automatically.
8. **A hard-coded probability:** the blackjack house-edge banner showed 0.4%. It now shows the computed edge for your rules.
9. **Deep links answered HTTP 404 on GitHub Pages.** The page still loaded through `404.html`, but Lighthouse and link-preview crawlers treat a 404 as an error. Fix: a real `index.html` copy per route.
10. **Blackjack scored 89 for returning visitors.** The house-edge banner's text arrived after the async strategy computation and became the largest paint (LCP 2.9 s). Fix: the label renders immediately and the number fills a reserved block. Score: 97.
11. **The US helpline on the Responsible Gambling page was out of date** (1-800-GAMBLER is no longer NCPG's number). Updated from NCPG's own pages.
12. **Weak-spot drills shared one page title across worlds.** Titles now include the world name; a unit test checks that every route's title is unique.
13. **Three wrong numbers in lesson text**, found by the content audit (see Phase 10).
14. **The rock bot bluffed too much to be a rock.** With a 2% bluff rate spread over every hand that missed, about half of Rocky's flop bets on a dry board were bluffs, because two pair or better is so rare. Rocky now never bluffs, which matches the tight-passive style the levels describe.

---

## 7. Design decisions and simplifications

All of these are documented in `METHODOLOGY.md`.

- **Blackjack strategy model:**
  - Two standard approximations: the dealer's distribution isn't recomputed after each player hit, and split hands are treated as independent.
  - The generated chart still matches the published 6-deck S17 DAS chart in every cell.
- **Poker grading:**
  - Calls and folds are graded against equity versus _random_ hands. Real players who bet usually hold stronger hands, and the UI says so.
  - Unopened preflop pots are graded against simplified, clearly labeled opening ranges, and score accuracy only (no EV figure).
- **Poker engine (fixed in Phase 8):** a short all-in raise used to reopen betting for players who had already acted. It now follows TDA Rule 43 (see METHODOLOGY.md).
- **Bots** are rule-based and meant to be believable, not strong (as the spec asks).
- **The craps bankroll option** models the pass line as win/lose with its exact EV.
- **Casino Night:** a table counts as a good choice if its best-play edge is within 1.2 points of the best table on the floor.
- **Hands per hour** in the bankroll simulator is a user input labeled "your estimate", not a claimed statistic.
- **The 1,000 ms blocking time Lighthouse first reported for `/blackjack`** turned out to be an artifact of its simulated throttling, which counts the background worker's startup as main-thread time. With real throttling that page measured 40 ms.

---

## 8. Not done / open items

- **Playtests** with 3–5 beginners: the script and the debug log are ready; the sessions themselves, and fixing what they find, are Oliver's to run.
- **Poker ranges are a teaching model.** Calls after the flop only rule out hands that would have raised; they don't narrow the range further.
- **No custom domain**, by choice; the site lives at the github.io address.
- **Lighthouse for first visits** was re-measured on 2026-12-11 on the live site (median of 3): Home 99, Blackjack map 99, Craps map 99; hubs: blackjack 99, poker 99, baccarat 99, roulette 97, craps 99; accessibility 100 everywhere. Before the age-gate fix four hubs scored 83–88; see the redesign write-up, problem 9.
- **Vercel and Netlify** configuration is still in place (`vercel.json`, `public/_redirects`) but those hosts aren't used.

---

## 9. Where things live

```
src/core/                  cards, seeded RNG, combinatorics, stats, formatting, Monte Carlo runner
src/games/<game>/          engine, probability, drills, lessons (content.ts), components, tabs
src/games/poker/data/      precomputed 169-hand grid (grid.json)
src/features/lessons/      lesson renderer, markdown, quizzes, demo registry
src/features/trainer/      drill player, spaced repetition, pool registry
src/features/campaign/     LevelRunner, grading, coach, Casino Night, level data (levels/*.ts)
src/features/bankroll-sim/ bankroll simulation and bet options
src/workers/               shared compute worker and its task registry
src/pages/                 route pages (home, campaign, explorer, bankroll, progress, certificate…)
src/store/                 the single persisted store, storage wrapper, announcer, sound
scripts/gen-poker-grid.ts  grid generator
scripts/pages-*.ts         per-route HTML and link-preview tags for GitHub Pages
scripts/verify-pwa-update.mjs  installed-app update check
src/seo.ts                 page titles and descriptions
src/features/placement/    the placement check's questions and scoring
src/store/sessionLog.ts    the ?debug=1 decision log
docs/PLAYTEST.md           playtest script
tests/unit, tests/e2e      Vitest and Playwright suites
tests/live                 smoke tests against the deployed site
README.md, METHODOLOGY.md  how to run, and how every number is computed
```

**Adding a campaign level** means adding an entry to a world file in `src/features/campaign/levels/`. A unit test fails if the level references a pool, demo or boss player that doesn't exist.
