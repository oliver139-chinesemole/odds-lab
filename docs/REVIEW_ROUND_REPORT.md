# Odds Lab: what was done in the review-and-expansion round

**Date:** 2026-12-11
**Brief:** "Odds Lab: review findings and campaign expansion" (Parts A–E)
**Base:** `0fd2181` (deployed). **Head:** `f212ae8` on local `main`, 68 commits.
**Pushed:** no. A push to `main` deploys, and the brief says to wait for Oliver.

This is a record of the round: what changed, the commit for each part, and the evidence. For what's next, see `docs/STATUS.md`.

---

## 1. Summary

- **Part A:** all 13 review fixes, one commit each.
- **Part B:** the "basics are solid" checklist, with evidence for every item.
- **Part C:** the campaign grew from **55 to 135 levels**, with Beginner, Intermediate and Advanced tiers in every world, tier badges, and an Advanced certificate.
- **Also fixed:** four problems found along the way (§6).
- **Part E:**
  - Every check passes: 819 unit tests, 83 Chromium e2e, 19 WebKit e2e, axe clean, first-visit Lighthouse 95–97 on the local build.
  - **One exception: the bundle is over budget**, at +66.3 KB gzipped JavaScript against +45 KB (§7).

## 2. Oliver's decisions (Part D)

| Question                                        | Answer                                      |
| ----------------------------------------------- | ------------------------------------------- |
| A3: should ★ need ≥ 50% accuracy?               | Yes                                         |
| A1: path order or world order?                  | Follow the world order                      |
| Card counting (bj-24…bj-30)?                    | Yes, include it                             |
| Tier rewards?                                   | Tier badges plus an Advanced certificate    |
| Push timing (A + B, then one world per deploy?) | **Not asked yet.** Nothing has been pushed. |

## 3. Part A: review fixes

| Item | What changed                                                                                                                                                                  | Commit        | Evidence                                                                               |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | -------------------------------------------------------------------------------------- |
| A1   | Home's learning path is built from `WORLDS` (Craps included, world order); 6-column grid                                                                                      | `5605189`     | `design.test.ts`: the path equals the non-final worlds in order                        |
| A2   | Bosses at the bottom of a map get 230 units below them (was 160)                                                                                                              | `cd581c3`     | e2e `campaign-fixes` A2: 7 maps × 3 progress states at 360px, label clears the caption |
| A3   | ★ needs the completion objective **and** ≥ 50% of graded decisions right. A run with no stars shows "Not passed yet", the missed calls in words, and Retry as the main button | `49e708a`     | Unit "50% floor" group; e2e A3 (all-wrong basics-01 → 0★, basics-02 stays locked)      |
| A4   | bj-10 placard reads "Single deck! · S17 · DAS · Blackjack pays 6:5"                                                                                                           | `0fee469`     | Content audit computes 1.23% with DAS                                                  |
| A5   | Standing on hard 13–16 against a 2 or 3 is explained by your own bust chance if you hit (engine `bustIfHit`)                                                                  | `0fee469`     | `blackjack.test.ts`: h14v2 mentions it, h12v2 doesn't                                  |
| A6   | Drills and the strategy chart use the bust chance after the peek (a 10 busts ~23%). bj-04 keeps 21% for the plain question and explains the difference                        | `0fee469`     | Audit: 21.25% before the peek, 23.02% after                                            |
| A7   | A deep link to a locked level shows a Locked page: the reason, plus a button to the level that opens it                                                                       | `06c951b`     | e2e A7 (`/campaign/craps/cr-06`); `placement.spec` updated                             |
| A8   | The header wordmark doesn't wrap; it's smaller under 380px, and Menu is icon-only under 360px (its accessible name is kept)                                                   | `3ca3cdb`     | Header measured one line, 57px tall, at 320, 360 and 390px; axe clean                  |
| A9   | Compact drill table on phones; each new spot scrolls the table and the buttons into view (instant with reduced motion)                                                        | `f32bc59`     | e2e `drill-phone.spec` at 375×667, motion on and off                                   |
| A10  | Poker grid cells are at least 24px (the grid scrolls sideways if needed); the "Generated by…" text is moved to METHODOLOGY                                                    | `02eaf09`     | No-overflow sweep at 360px; axe                                                        |
| A11  | No Luck card when a level has no chips; Ace's look comes from decision accuracy only                                                                                          | `49e708a`     | Unit test of `resultsLook`                                                             |
| A12  | Weak-spot drills for Hold'em, Roulette and Craps. All six game worlds now have one                                                                                            | world commits | Each world's drill pool rebuilds spots from their ids                                  |
| A13  | bj-03's hit-or-stand filter offers only Hit and Stand and grades the better of the two                                                                                        | `0fee469`     | Unit test: all 60 cells match the chart                                                |

## 4. Part B: "basics are good to go"

| #   | Item                                    | Status and evidence                                                                                                                                                                            |
| --- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | A1–A13 done                             | Yes, §3 (A3 after Oliver's yes)                                                                                                                                                                |
| 2   | Full verification with real counts      | Final counts in §7                                                                                                                                                                             |
| 3   | First-run e2e at 375×667, keyboard only | `tests/e2e/first-run.spec.ts` (`ca78467`): age gate → Home → "Start the campaign" → basics-01 answered right → 3★ → basics-02 opens → Ace stands on it → reload keeps it → "Continue campaign" |
| 4   | The same at 1280×800, reduced motion    | The same spec, second project; checks Ace doesn't animate                                                                                                                                      |
| 5   | basics-07…basics-10 first               | Built first, inside the Intermediate commit `e1d93ae`. A tier must end with its boss, so 07–12 went in together                                                                                |
| 6   | WebKit smoke                            | New `webkit` Playwright project (`0b27f53`, `npm run test:e2e:webkit`): smoke, map walk, PWA and every axe sweep, **19/19**                                                                    |

## 5. Part C: the expansion

### Phase 1: infrastructure (no content)

| Commit    | What                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `bdad7e3` | Rules and rewards:<br>• `LevelDef.tier` (a missing tier means Beginner) and `unlock.minTierStars`, counted in the level's own tier only.<br>• `WorldDef.tierBadges`. World badges now count Beginner levels only, so their meaning didn't change.<br>• "Continue" goes tier by tier.<br>• Ranks are shares of the Beginner stars, so adding levels can't lower one.<br>• `/certificate/advanced`.<br>• Data rules are checked by tests: contiguous tiers, each starting from the previous tier's boss and ending with its own, `minTierStars` reachable, ≥ 5 graded decisions, unique badge ids. |
| `133ed94` | Map:<br>• Every boss gets the boss gap.<br>• A signpost marks where each new tier starts.<br>• A finished tier folds into a summary row that opens on tap.<br>• Ace's walk tracks a level id, not an index.<br>• Scenery follows the real road.                                                                                                                                                                                                                                                                                                                                                  |
| `c93670d` | The content audit's table is split into `tests/unit/audit/<world>.ts`, so worlds could be built in parallel                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `d31c401` | `gamblersRuin(p, start, target)`, exact and overflow-safe (used by basics-15 and rl-12)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `3cd501b` | Each game lists its own drill pools                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `d756300` | Casino Night is configurable: the floor, sessions, stakes and margin come from the level                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `31b622f` | Level content loads with the campaign pages, not the app shell. Home and the header read generated metadata (`npm run gen:levels`; a test fails when it's stale). Entry chunk: 115.2 → 97.7 KB gzipped at the time                                                                                                                                                                                                                                                                                                                                                                               |

### Phases 2–3: content and engine additions

Six agents each built one world in its own git worktree, under a shared brief (file ownership, tests first, every number audited). The lead reviewed each branch before merging:

- the engine diffs
- every `given` audit entry, so that no result is ever marked "given"
- a sample of the level text

The merges were cherry-picks onto `main` in finishing order (Basics first), each followed by metadata regeneration and the full unit suite.

| World        | New levels                                                        | Tier bosses (`minTierStars`)                   | Engine additions (all tested first)                                                                                                                                                                                                                                                                      | Commits             |
| ------------ | ----------------------------------------------------------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| Basics       | basics-07…12 Intermediate, 13…18 Advanced                         | basics-12 (10), basics-18 timed exam (10)      | `basicsMath.ts`:<br>• bet moments and session spread<br>• "at least once"<br>• Bayes<br>• binomial tails<br>• seeded red-spin run with a 95% CI<br><br>New pools: `basics-spread`, `basics-counting`, `basics-exam`                                                                                      | `e1d93ae`…`5544cf6` |
| Baccarat     | bac-07…11, bac-12…16                                              | bac-11 (8), bac-16 (8)                         | `enumerateHands` for any shoe, with:<br>• exact prices for EZ (1.02%), Super 6 (1.46%), Dragon 7 (7.61%) and Panda 8 (10.19%)<br>• 4% commission<br>• effect of removal<br>• P(ahead after n hands)<br>• follow-the-shoe edge<br><br>Seeded shoe study                                                   | `a667e09`…`03e8327` |
| Blackjack    | bj-16…23, bj-24…30 (counting included)                            | bj-23 H17 shoe (14), bj-30 count the shoe (12) | Strategy on any shoe composition, plus:<br>• `chartChanges` (H17 flips: 11 vs A, soft 18 vs 2, soft 19 vs 6)<br>• Hi-Lo running and true count<br>• index plays derived by the engine<br>• count check-ins at the boss table<br><br>Four new pools                                                       | `c80dce0`…`4cbdace` |
| Hold'em      | pk-16…23, pk-24…31                                                | pk-23 heads-up (14), pk-31 6-max (14)          | Exact matchup table over all 1,712,304 boards (24 classic matchups), plus:<br>• call/fold on the turn and the river<br>• exact equity against a range<br>• short-stack push/fold (exact P(call); Monte Carlo equity with a CI)                                                                           | `4639a68`…`07dc10d` |
| Roulette     | rl-06…10, rl-11…16                                                | rl-10 American (8), rl-16 high roller (10)     | • Exact session spread and Martingale series<br>• La partage / en prison (1/74 ≈ 1.35%)<br>• Exact bold play (fractional Gauss–Jordan)<br>• Chi-square bias test with seeded spins<br>• Call bets as bundles<br>• Rebuildable drill spots                                                                | `6b7a16e`…`c6e9967` |
| Craps        | cr-07…13, cr-14…20                                                | cr-13 (12), cr-20 hot table (12)               | Exact rolls per decision (557/165), edge per roll, plus:<br>• odds and lay (3-4-5×: 7/1870)<br>• come / don't come<br>• place 4/5/9/10 and buy bets<br>• Iron Cross<br>• shooter's hand (1671/196 rolls)<br><br>Settlement as a pure function, so boss tables can offer every bet                        | `b88e3e3`…`9b55c5f` |
| Casino Night | cn-02 High Limit (Intermediate), cn-03 The Grand Final (Advanced) | both bosses                                    | New floor tables, with edges from the strategy engine:<br>• single-deck 6:5 trap (1.232%)<br>• 2-deck H17 (0.392%)<br>• 6-deck late surrender (0.334%)<br><br>High Limit: 5× stakes, 0.8-point margin. Grand Final: 10× stakes, 0.5-point margin. A test checks which tables each evening counts as good | `39c7edf`           |

- **Tier badges:** every world has its two tier badges.
- **Casino Night's badges:** "Casino Night: High Limit" and "Odds Lab Advanced Graduate".
- **Levels, by tier:**

| World        | Beginner | Intermediate | Advanced |   Total |
| ------------ | -------: | -----------: | -------: | ------: |
| Basics       |        6 |            6 |        6 |      18 |
| Baccarat     |        6 |            5 |        5 |      16 |
| Blackjack    |       15 |            8 |        7 |      30 |
| Hold'em      |       16 |            8 |        8 |      32 |
| Roulette     |        5 |            5 |        6 |      16 |
| Craps        |        6 |            7 |        7 |      20 |
| Casino Night |        1 |            1 |        1 |       3 |
| **Total**    |   **55** |       **40** |   **40** | **135** |

Optional C5 top-ups were added to the thinnest Beginner levels: bac-04 (+2 steps), rl-03 (+3), cr-01 (+1) and cr-03 (+1). Stars already earned are unaffected.

## 6. Problems found and fixed along the way

| Problem                                                                                                                                                              | Fix                                                                                                                            | Commit    |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | --------- |
| The right answer was first in about half of all questions (Blackjack 13 of 14; the new Baccarat tier 26 of 37), so always clicking the first option could earn stars | Options are shown in a seeded order that is stable across retries; grading is unchanged. A test caps the first position at 40% | `ef33a20` |
| Negative answers (an EV, a running count) couldn't be typed on iPhones: the decimal keypad has no minus key                                                          | Quiz and drill answers use the standard keyboard; the bankroll field keeps the keypad                                          | `05aec24` |
| A dealer hand of five or six cards pushed the blackjack table 32px sideways on phones (present since Phase 3)                                                        | The dealer's cards wrap                                                                                                        | `5b9f0c6` |
| On a 360px phone, a tier signpost overlapped the boss label above it by ~16px (labels are in pixels, the map scales)                                                 | Spacing sized for a 320px phone with a three-line label; the unit test now checks pixel margins                                | `d979924` |
| Every level's text sat in the app shell's entry chunk and would grow with each new level                                                                             | Split into generated metadata and lazily loaded content                                                                        | `31b622f` |
| `.claude/` worktrees made ESLint lint six copies of the project                                                                                                      | Ignored in git, ESLint and Prettier                                                                                            | `bbf3149` |

## 7. Part E: definition of done

| Check                                                     | Result                                                                                                                                                                                                                           |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npx prettier --check .`, `npx tsc -b`, `npm run lint`    | Clean                                                                                                                                                                                                                            |
| `npm test`                                                | **819 passed**, 44 files (was 323)                                                                                                                                                                                               |
| `npm run test:e2e` (Chromium)                             | **83 passed** (was 38)                                                                                                                                                                                                           |
| `npm run test:e2e:webkit`                                 | **19 passed**                                                                                                                                                                                                                    |
| Axe on new routes, both themes, reduced motion on and off | No serious or critical violations: the original 36 routes, plus 43 expansion routes with every level unlocked (tier bosses, each tier's first level, one of each type, every map). Each new boss is also checked mid-play        |
| 360px keyboard-only check of each new boss                | `tests/e2e/bosses.spec.ts`: all 14 tier bosses (cn-02 and cn-03 included) start with Enter, have no sideways scrolling and are axe clean in play. Step and drill bosses are played to the results; table bosses for a few rounds |
| First-visit Lighthouse ≥ 90 (median of 3)                 | **95–97** on Home, all 7 world maps and the 5 game hubs (local preview build; accessibility 100)                                                                                                                                 |
| Bundle within +45 KB JS (vs `caff343`)                    | **Not met: +66.3 KB gzipped JS.** Nearly all of it is level text and new engines, loaded only by campaign pages. The entry chunk is 99.6 KB (115.2 before the content split)                                                     |
| Status note as `docs/STATUS.md`                           | Done (`f212ae8`)                                                                                                                                                                                                                 |
| METHODOLOGY.md for every new calculation                  | Each world's section, plus core (`gamblersRuin`), campaign tiers, badges and ranks, and Casino Night's floors                                                                                                                    |

## 8. Where the spec tables were not followed exactly

All numbers are still engine-computed and audited.

- **Engine code instead of data-only:**
  - bac-10 and bac-15 use new engine functions. The bankroll simulator can't switch between Banker and Player bets.
  - bj-22 became a pool, because one level carries one rule set.
  - bj-24 needed the composition engine.
  - rl-07, rl-09, rl-14, cr-09, cr-10, cr-17 and cr-19 gained small tested functions, so that no number is typed in.
- **bac-14:** uses exact effect-of-removal instead of a seeded simulation.
- **bj-29:** its indices are the site's own (6 decks, S17, DAS). Insurance comes out at +4, where published tables usually say +3; the level text says so.
- **bj-30:** doesn't grade bet sizing. Its bonus is 95% accuracy instead of the timer, because typed count check-ins can't beat a timer.
- **Hold'em:**
  - pk-18 is a numeric equity estimate (±5 points) built on the exact matchup table.
  - pk-22 has a defined river model (METHODOLOGY).
  - pk-29 uses Rocky, Max and Cal (Sasha is the pk-23 boss).
  - pk-30 is small blind against big blind, with no ICM.
- **rl-15:** also asks chance-to-win questions.
- **cr-16:** teaches both buy-bet commission rules.
- **cn-02 and cn-03:** also require cn-01 and cn-02 respectively.
- **Casino Night's floors:** add only blackjack variants, because the roulette and baccarat tables can't play their variants yet (the engines price them).

## 9. Calls made without asking (all easy to reverse)

- **"Continue campaign" goes tier by tier:** every world's Beginner levels first. Otherwise a beginner would be sent through all 18 Basics levels before Baccarat. This is `nextLevel` in `src/features/campaign/levels/rules.ts`.
- **The seeded option order applies to existing levels too:** `optionOrder` in `StepsPlayer.tsx`.
- **Ranks are anchored to the Beginner stars,** so the bigger campaign can't demote anyone.

## 10. Waiting on Oliver, and not verified

**Waiting on Oliver:**

1. Push timing.
2. The bundle budget: a separate content allowance, or trimmed text.
3. The two product calls in §9.
4. Removing the six agent worktrees in `.claude/worktrees/`. All their commits are on `main`.

**Not verified:**

- real phones and screen readers
- Firefox
- the 60–80-round table bosses played to the end
- beginner playtests
- the live site: the smoke suite, the installed-app update and Lighthouse, all after a push
