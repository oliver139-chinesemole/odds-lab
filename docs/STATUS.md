# Odds Lab: status and candidate next steps

**As of 2026-12-11. Local `main` is 67 commits ahead of `origin/main` (`0fd2181`, the deployed site). Nothing from this round is pushed: a push deploys, and Oliver hasn't said when.**

This file is for Oliver and for an AI agent deciding what to work on next. It says what exists, what has been verified (and how), what has **not** been verified, and what is waiting on a decision. It replaces `docs/STATUS_AND_NEXT_STEPS.md`.

Read first: `docs/AGENT_HANDOFF.md` (rules, commands, recipes, including the tier and audit-table recipes). Also: `METHODOLOGY.md` (how every number and grade is computed), `docs/REDESIGN.md`, `docs/BUILD_REPORT.md`, `docs/PLAYTEST.md`.

---

## 1. Snapshot

Odds Lab is a free, static site that teaches the probability behind blackjack, Texas Hold'em, baccarat, roulette and craps: lessons, drills, tables with fake chips, a campaign with stars, an Explorer, a bankroll simulator and a placement check. No real money, accounts, backend or analytics; progress lives in `localStorage` (`oddslab:v1`).

**The campaign now has 135 levels in three tiers** (it had 55):

| World        | Beginner | Intermediate | Advanced | Total | Weak-spot drill    |
| ------------ | -------: | -----------: | -------: | ----: | ------------------ |
| Basics       |        6 |            6 |        6 |    18 | `basics-edge`      |
| Baccarat     |        6 |            5 |        5 |    16 | `baccarat-tableau` |
| Blackjack    |       15 |            8 |        7 |    30 | `bj-strategy`      |
| Hold'em      |       16 |            8 |        8 |    32 | `poker-matchups`   |
| Roulette     |        5 |            5 |        6 |    16 | `roulette-bets`    |
| Craps        |        6 |            7 |        7 |    20 | `craps-bets`       |
| Casino Night |        1 |            1 |        1 |     3 | —                  |

**Health of local `main`** (all measured on 2026-12-11 on Oliver's loaded laptop):

| Check                                     | Result                                                                                                                                                          |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Prettier, `tsc -b`, ESLint                | Clean                                                                                                                                                           |
| Unit tests (Vitest)                       | 819 passing in 44 files (was 323)                                                                                                                               |
| End-to-end, Chromium (`npm run test:e2e`) | 83 passing (was 38)                                                                                                                                             |
| End-to-end, WebKit (`test:e2e:webkit`)    | 19 passing: smoke, map walk, PWA and every axe sweep                                                                                                            |
| Accessibility (axe-core)                  | No serious or critical violations: 36 routes, plus 43 expansion routes with every level unlocked, both themes, reduced motion on and off; each new boss in play |
| Lighthouse, first visit (median of 3)     | Performance 95–97 on Home, all seven world maps and the five game hubs (local preview build); accessibility 100                                                 |
| Bundle vs `caff343`                       | Total gzipped JS **+66.3 KB (budget +45: over by 21.3 KB)**; entry chunk 99.6 KB (115.2 before this round)                                                      |
| Live smoke, installed-app update          | Not re-run: nothing is deployed yet                                                                                                                             |

## 2. What this round did

The work followed "Odds Lab: review findings and campaign expansion" (Parts A–E), in order.

**Part A, review fixes.** All 13, one commit each:

- **A1:** Home's learning path is built from the campaign worlds, so Craps is included.
- **A2:** room under a boss at the bottom of a map.
- **A3:** ★ needs at least 50% of decisions right (Oliver approved). A run without stars lists what was missed.
- **A4:** bj-10's placard says DAS.
- **A5:** standing on 13–16 against a 2 or 3 is explained by your own bust chance.
- **A6:** the dealer's bust chance after the peek.
- **A7:** a deep link to a locked level says why.
- **A8:** a one-line header on phones.
- **A9:** the drill table stays in view on phones.
- **A10:** poker grid cells are 24px.
- **A11:** no empty Luck card; Ace's look comes from accuracy.
- **A12:** weak-spot drills for Hold'em, Roulette and Craps, which came with the new drill pools.
- **A13:** the hit-or-stand drill offers only Hit and Stand.

**Part B, "basics are solid".**

- A keyboard-only first-run e2e at 375×667, and the same at 1280×800 with reduced motion.
- A WebKit Playwright project.
- basics-07…10 close the variance, law of large numbers and independence gap.

**Part C, the expansion.**

- **Phase 1:** `tier` and `minTierStars`, tier badges, and ranks anchored to the Beginner stars, so adding levels can never lower a rank. On the map: signposts, finished tiers fold into a summary row, and every boss gets room.
  - "Continue campaign" goes tier by tier.
  - The Advanced certificate is at `/certificate/advanced`, earned by cn-03.
- **Phases 2–3:** six worlds were built in parallel by agents in git worktrees, then reviewed and cherry-picked. Each world's engine additions were test-first; every number in the text is computed and audited. Casino Night got a configurable floor, and cn-02 and cn-03 were added.

**Found and fixed along the way:**

- **Answer positions:** the right answer was first in about half of all questions (13 of 14 in Blackjack), so options are now shown in a seeded, stable order.
- **iPhone keypad:** number answers couldn't be negative, because the decimal keypad has no minus key.
- **Dealer hand:** a long dealer hand pushed the blackjack table sideways on phones.
- **Signposts:** they overlapped boss labels on narrow phones.
- **Level text weight:** the text was in the app shell's entry chunk. It now loads with the campaign pages (`levels/rules.ts` over a generated `meta.generated.json`; run `npm run gen:levels` after editing a level).

**Where agents built a level differently from the spec table** (all numbers still engine-computed):

- **Engine code instead of data-only:**
  - bac-10 and bac-15 use new engine functions. The bankroll simulator can't switch between Banker and Player bets, so bac-15 couldn't be data-only.
  - bj-22 became a pool, because one level carries one rule set.
  - bj-24 needed the composition engine.
  - rl-07, rl-09, rl-14, cr-09, cr-10, cr-17 and cr-19 gained small tested functions, so that no number is typed in.
- **bac-14:** uses exact effect-of-removal instead of a simulation.
- **bj-29 index plays:** derived by the engine for 6 decks, S17, DAS. Insurance comes out at +4, where published tables usually say +3; the level says the indices are the site's own.
- **bj-30:** doesn't grade bet sizing. Its bonus is 95% accuracy, because typed count check-ins can't beat a timer.
- **pk-18:** a numeric equity estimate (±5 points) built on an exact matchup table.
- **pk-22:** its river model is defined in METHODOLOGY.
- **pk-30:** small blind against big blind, with no ICM.
- **cr-16:** teaches both commission rules for buy bets.
- **cn-02 and cn-03:** also require cn-01 and cn-02 respectively.

## 3. Waiting on Oliver

1. **When to push.** The review asked "Part A + B as one deploy, then Part C one world per deploy?" (Part D, item 5). It was never answered. Everything is committed locally. The commits are ordered so Part A and B come first, but the Part C world commits were cherry-picked as they finished, so "one world per deploy" would need re-slicing.
2. **The bundle budget.** Total gzipped JavaScript is +66.3 KB against the +45 KB budget, which was set for the redesign's UI weight. Nearly all of the overage is level text and the new engines. That content loads only on campaign pages, and the entry chunk is smaller than before this round. Options:
   - accept a separate content allowance, or
   - trim level text.
3. **Two product calls made without asking**, both easy to reverse:
   - **"Continue campaign" goes tier by tier:** all Beginner levels everywhere first. Otherwise a beginner would be sent through all 18 Basics levels before Baccarat. This is `nextLevel` in `levels/rules.ts`.
   - **Option order:** lesson and scenario options are now shown in a seeded order (`optionOrder` in `StepsPlayer.tsx`), which changes what existing levels look like.
4. **Agent worktrees.** Six worktrees under `.claude/worktrees/` and their `worktree-agent-*` branches are still on disk. Every commit is on `main` (cherry-picked), so they can be removed with `git worktree remove` and `git branch -D`.

## 4. What is verified, and what is not

**Verified automatically:**

- **Numbers:** every number in lesson and level text is recomputed by an engine (`tests/unit/audit/<world>.ts`). Each new engine has its own tests: exact enumeration or recursion, and seeded simulations checked against 95% confidence intervals.
- **Data rules:**
  - Tiers are contiguous; each one hangs off the previous boss and ends with its own boss.
  - `minTierStars` is reachable.
  - Lessons and scenarios grade at least 5 decisions.
  - Badge ids are unique.
  - The metadata is current.
- **Phone play:**
  - Every new boss: started with the keyboard at 360px, axe-clean in play, and no sideways scrolling.
  - Step and drill bosses are played to the results screen; table bosses for a few rounds.
  - The first-run flow, on a phone and a laptop.
- **Maps:** signposts clear boss labels in every world, folding works from the keyboard, and Ace's walk still works.

**Not verified:**

1. **Real devices and screen readers.** Every phone check is browser emulation. There has been no VoiceOver or NVDA pass, notably on the new tier summary rows and the bj-30 count check-in.
2. **Firefox**, and WebKit beyond its subset.
3. **Long table bosses played to the end.** The 60–80-round bosses (bac-16, pk-31, rl-16, cr-20, bj-30) are only checked for a few rounds automatically.
4. **Real users.** The playtests in `docs/PLAYTEST.md` haven't happened, and the expansion makes them more useful: are the Advanced levels pitched right?
5. **The live site.** Nothing is deployed, so the live smoke suite and `npm run verify:pwa-update` still need running after a push.

## 5. Candidate next steps

- **P0 (Oliver):**
  - The decisions in §3.
  - Playtests, including at least one learner who reaches an Intermediate tier.
- **P1:** after a push, run the live smoke suite, `verify:pwa-update` and live Lighthouse (first visit and `--returning`).
- **P1:**
  - A playable French roulette table (la partage) and EZ / Super 6 baccarat tables. The engines price them already, so the Casino Night floor and the final bosses could use them; today the floor adds only blackjack variants, because those are playable.
  - Then extend the Casino Night floor with them.
- **P2:**
  - Split the level-content chunk by world: each campaign page loads all 38 KB gzipped today.
  - Remove the agent worktrees once Oliver agrees.
- **P2:** `tests/unit/poker-eval.test.ts`'s speed check still fails under heavy load. It now takes the best of five runs, but CI is the reliable place for it.

## 6. Commands and environment notes

Before npm commands on Oliver's laptop: `export PATH="$HOME/.nvm/versions/node/v22.23.2/bin:$PATH"`.

```bash
npx prettier --check . && npx tsc -b && npm run lint && npm test   # fast checks
npm run gen:levels                                                 # after adding or editing a level
npm run test:e2e                                                   # Chromium (builds, serves on 4173)
npm run test:e2e:webkit                                            # WebKit: smoke, map walk, PWA, axe
node scripts/lighthouse.mjs <baseUrl> <routes…> [--returning] [--runs=3]
```

- **A loaded laptop:**
  - The machine often runs at load averages of 10–90. Timing tests can fail locally, so report Lighthouse medians.
  - If Playwright's webServer times out, run `npm run build && npx vite preview --port 4173` yourself; Playwright reuses it.
- **Pushing:** push over HTTPS as `oliver139-chinesemole`, and commit with the noreply email. A push to `main` deploys, so push only when Oliver says.
