# Methodology

How each number shown in Odds Lab is computed. The rule throughout: **compute, don't copy**. Exact values come from enumeration or recursion; when that isn't practical, Monte Carlo simulation is used and the sample size and 95% confidence interval are shown. Reference values from the build spec (§11) are reproduced by unit tests, not typed into the UI.

## Shared foundations (`src/core`)

- **Randomness.** Every random event uses `mulberry32`, a seeded 32-bit PRNG (`src/core/rng.ts`). Shuffles are Fisher–Yates. The seed is shown as "Hand #XXXXXXXX" / "Shoe #…", so any deal can be replayed. ESLint forbids `Math.random`.
- **Exact counts.** `nCr` and factorials use `BigInt`; probabilities stay as exact fractions `{numerator, denominator}` and become decimals only for display.
- **Confidence intervals.** Simulated proportions use the Wilson score interval (95%); simulated means use the normal approximation from running sums. A 95% interval misses the true value about 1 time in 20 by design; the UI says so where simulated values are compared with exact ones.
- **Gambler's ruin** (`src/core/ruin.ts`): the chance of reaching a target before going broke with one-unit even-money bets that win with probability p is (1 − r^start) / (1 − r^target) with r = q/p (start / target when p = ½), computed in log space with `expm1` so long or very unfair games don't overflow. Unit tests check the recurrence P(i) = p·P(i+1) + q·P(i−1), the complement for the other side, the closed form, and a seeded simulation.
- **Heavy work** runs in a Web Worker (`src/workers`), with progress reporting and cancellation (worker termination).

## Probability Basics

Lesson numbers are derived in each lesson's "Show the math" panel (e.g. P(two aces) = 4/52 · 3/51 = 1/221; roulette single number EV = −1/37). Demos are seeded simulations. The claim that "a run of 6+ of one color is very likely in 200 spins" is checked by a unit test (simulation, 5,000 sessions).

The Intermediate and Advanced levels use `src/content/basicsMath.ts` (tests: `tests/unit/basics-math.test.ts`):

- **Spread of a bet.** A bet is a list of exact outcomes (chance, payout). EV, E[X²] and the variance E[X²] − EV² stay exact fractions; only the SD takes a square root. Red on a European wheel has variance 1368/1369 (SD ≈ 1.00), one number E[X²] = 1261/37 (SD ≈ 5.84), and Banker's push on a tie lowers its SD to ≈ 0.93. A session of n independent bets has mean n·EV and SD √n·σ. "Roughly 95% of sessions" means mean ± 2 SD, the normal approximation; for every range a level or drill asks about, a test sums the exact binomial distribution of wins and checks that the range holds between 93% and 97% of sessions.
- **The long run.** P(still ahead after n bets on red) is the exact binomial tail P(wins > n/2), summed term by term with each term built in log space so n = 10,000 neither overflows nor underflows. It matches BigInt sums at 100 and 1,000 spins to 10⁻¹². Red is ahead about 35.5% of the time after 100 spins and 0.33% after 10,000.
- **At least once.** 1 − (1 − p)ⁿ in exact fractions, checked against a brute-force count of all 6⁴ four-roll sequences and the one-more-try recurrence: de Méré's 671/1296 ≈ 51.8% against 1 − (35/36)²⁴ ≈ 49.1%, with 25 rolls the first count past 50%.
- **Bayes.** P(H | E) = P(H)·P(E | H) / (P(H)·P(E | H) + P(not H)·P(E | not H)) in exact fractions. Tests check that two updates in a row equal one update on both pieces of evidence, and that k sixes from a 50/50 bag (fair die or one that shows 6 half the time) give odds of 3ᵏ to 1.
- **Drill pools** (`src/content/basicsPools.ts`, tests: `tests/unit/basics-pools.test.ts`). "Spread of a bet" builds the answer and every wrong option from the same exact moments: the variance without its square root, |EV|, twice or half the SD, n·σ instead of √n·σ, a ±1 SD range, or a range that forgets the EV. Options whose labels repeat are dropped. "Counting combinations" uses exact BigInt `nCr`, factorials and products; each wrong option is the count for one specific mistake (order counted, repeats allowed, the wrong number of cards left). Tests recount every answer by brute force (all 1,326 two-card hands, every flop from 50 cards, every seating) or against the poker engine's hand table. The final exam's pool draws each spot from the EV, house-edge, spread and counting pools and builds it with that pool, so a missed spot is named exactly as in its own drill.

## Baccarat (`src/games/baccarat`)

- **Rules.** Standard punto banco: naturals on 8–9, Player draws on 0–5, Banker follows the standard tableau (`bankerDraws`). Banker wins pay 0.95:1 (5% commission), Tie pays 8:1, Player/Banker bets push on a tie, Pair side bets pay 11:1.
- **Exact probabilities** (`enumerateBaccarat`): every ordered card sequence from an n-deck shoe is enumerated by point value without replacement. Terminal 4- and 5-card sequences are weighted by the number of 6-card sequences that extend them, so all weights share the denominator N(N−1)…(N−5). For 8 decks this is ≈4.98·10¹⁵ < 2⁵³, so integer sums are exact in IEEE doubles. Results (8 decks): Banker 45.8597%, Player 44.6247%, Tie 9.5156%; house edges 1.0579%, 1.2351%, 14.3596%. These match §11 to 4 decimal places (unit test).
- **Pair side bet:** P(first two cards share a rank) = (4d − 1)/(52d − 1) = 31/415 for 8 decks; EV at 11:1 = −43/415 ≈ −10.36%.
- **Simulation check:** 1,000,000 hands from a continuously dealt shoe (reshuffled at a cut card 14 cards from the end). The unit test requires each outcome's 95% CI to contain the exact value and the run to finish in under 3 s. Across seeds 1–5 at 4M hands every |z| < 1.1 (no detectable bias); a different seed once produced a 2.2σ deviation, which is expected occasionally at 95%.
- **Scoreboard simulation:** full shoes are dealt and the longest same-winner streak (ties ignored) and the result after 3+ Banker wins are tallied.

## Blackjack (`src/games/blackjack`)

- **Rules engine** (`engine.ts`): configurable decks, S17/H17, DAS, double restrictions, re-splits (to 2–4 hands), re-splitting aces, hitting split aces, late surrender, 3:2 or 6:5 naturals, and dealer peek (with no peek, a dealer natural takes all bets, including doubles and splits). Split hands that make 21 are not naturals. Insurance pays 2:1.
- **Naturals** are exact fractions: 2 · (4d/52d) · (16d/(52d − 1)): 4.827% (1 deck), 4.749% (6), 4.745% (8), matching §11.
- **Dealer outcome table** (`dealerDistribution`): recursion over the dealer's draws. In the exact version the shoe composition shrinks after every card (upcard removed); in the infinite-deck version every value keeps probability 1/13 (tens 4/13). The §11 bust rates (infinite deck, not conditioned on peek, S17 and H17) are reproduced to 0.1% for every upcard (unit test).
- **Basic strategy** (`strategy.ts`) is generated, not copied. For every upcard and every two-card hand: remove those three cards from the shoe; compute the dealer's exact final distribution for that composition (conditioned on no dealer natural when the dealer peeks with an A or 10 up); compute stand EV for every total; compute hit EV by recursion over the player's draws with depletion; double EV = 2 × one-card stand EV; surrender = −0.5; split EV = 2 × the EV of one split hand, where a re-split option is valued recursively as 2 × the EV of a further split hand. Approximations: the dealer distribution is not recomputed after each player hit, and the two split hands are treated as independent. A chart cell (e.g. hard 16 vs 10) weights the two-card hands that make it by their deal probability. The generated 6-deck S17 DAS chart matches the standard published chart in every cell; the §11 sanity checks are unit tests.
- **Computed house edge:** the overall EV of perfect play is summed over every deal: naturals (paid unless the dealer also has one), dealer peek naturals, and the best action's EV for every other hand. For 6 decks S17 DAS 3:2 no surrender this gives 0.405%. Rule effects computed the same way: 6:5 adds about 1.36 points, H17 about 0.21, late surrender saves about 0.07.
- **Simulated house edge:** a fast simulator plays the computed strategy (never insurance) from a shoe reshuffled at the cut card. The unit test runs 2,000,000 hands for 6D S17 DAS and requires the 95% CI to overlap 0.4–0.5%. The Odds tab runs 1,000,000 hands for any rule set and shows the CI.
- **6:5 cost** is exact: P(player natural) × P(dealer has no natural | player natural) × 0.3.
- **Insurance EV** = 3·P(hole card is a ten) − 1, using the shoe minus the cards in view.
- **Card counting demo:** the simulator tracks a Hi-Lo running count (+1 for 2–6, −1 for tens and aces), the true count is running count ÷ decks left, and results of flat-bet basic strategy are averaged per true-count bucket with 95% CIs.
- **Bankroll simulator:** blackjack payoffs come from 1,000,000 simulated hands of basic strategy for the user's rules (seeded), not from a published table.

## Texas Hold'em (`src/games/poker`)

- **Evaluator** (`evaluator.ts`): 5–7 cards as ints (rank × 4 + suit). Per-suit 13-bit rank masks give flushes and straights directly; pairs, trips and quads come from intersections of the suit masks (a rank present in k suits appears k times), so there is no per-rank loop. The score is one integer (category, then five rank nibbles), so ties and kickers compare exactly. A unit test evaluates all 2,598,960 five-card hands and reproduces every §11 count; another checks every category boundary. Speed: ≈13M seven-card hands/s on the development laptop (test requires ≥ 5M).
- **Hand-ranking counts** shown in the UI are computed from their counting formulas (e.g. full house = 13·C(4,3)·12·C(4,2)) and cross-checked by the enumeration.
- **Preflop facts** are exact fractions (pocket pair 3/51, a specific pair 1/221, suited 12/51, suited connectors 48/1326 counting 3-2 through A-K).
- **Outs**: every unseen card is tried and grouped by the category it makes. "By the river" is computed exactly over all 1,081 turn/river pairs (so runner-runner draws count) and shown next to the rule of 2 and 4. The §11 draw values (34.97%, 31.45%) are unit tests.
- **Equity** (`equity.ts`): when every opponent hand is known and the remaining boards number ≤ 2,000,000, every board is enumerated (exact); otherwise Monte Carlo with a seeded RNG and a 95% CI on equity. Ties split the pot equally. AA vs KK preflop by Monte Carlo is a unit test (CI overlaps 81–82%); hand vs hand on a flop enumerates 990 runouts.
- **169-hand grid** (`data/grid.json`): generated by `scripts/gen-poker-grid.ts`, 30,000 seeded Monte Carlo deals per class per opponent count (1–9), so each cell's 95% half-width is at most ±0.57%. AA vs one random hand: 85.45%.
- **Ranges** use standard notation (77+, ATs+, A2s-A5s, AK). The opening ranges by position are a **simplified teaching aid**, not solver output.
- **Betting rules:** standard no-limit. A raise must be at least the previous full bet or raise. A short all-in (less than a full raise) does not reopen betting for players who already acted: they may only call or fold, unless the increase they face, counting several short all-ins together, adds up to a full raise (TDA Rule 43). Side pots are built in layers of contributions. Unit tests cover heads-up, three-way and cumulative short all-ins.
- **Bots** follow explicit ranges (`src/games/poker/bots.ts`). Each style has a share of hands it opens with and plays when nobody has raised, a share it re-raises and plays against a raise (hands ordered by heads-up equity from the grid), a weakest made hand it bets with when checked to and one it raises with, and a bluff frequency (bluff-raises at a quarter of it). Made-hand strength counts only pairs that use a hole card: no pair, weak pair, top pair or overpair, two pair, three of a kind, straight or better. Calls after the flop are decided by price, using a quick 150-sample equity estimate against random hands. The bots are meant to be believable, not strong. The ranges are a teaching model, not solver output.
- **Grading poker decisions**: unopened preflop pots are graded against the seat's simplified opening range (accuracy only, no EV figure). Any decision facing a bet is graded by EV(call) = equity × (pot + call) − call, with equity against the ranges the live opponents represent. Each range is rebuilt from that opponent's actions this hand with the same rules the bot plays by: preflop actions keep or drop whole hand classes, and each bet, raise or check after the flop reweights the remaining combos by how likely they were to act that way (a bluff counts with the bot's bluff frequency). Calls after the flop only rule out hands that would have raised; they don't narrow the range further (a stated simplification). Equity is a 4,000-sample Monte Carlo over those weighted ranges, and equity against random hands is reported alongside for comparison. A unit test plays 150 bot-only hands and checks that at every decision each bot's real hand is inside its rebuilt range. Mistake cost is |EV| in big blinds. Campaign tables rebuy the player after busting so stars never depend on luck.

## Roulette (`src/games/roulette`)

- Every bet's probability is exact: numbers covered ÷ pockets (37 or 38). EV per unit = (payout + 1) · k/N − 1. All European bets are −1/37 (2.70%); all American bets −2/38 (5.26%) except the five-number bet, −3/38 (7.89%). These are unit tests (§11).
- **Betting-system debunker:** 10,000 seeded sessions of even-money bets on red with flat, Martingale, Fibonacci or D'Alembert sizing, capped by the table maximum and the bankroll. It reports the share of sessions ahead, how many ran out of money, the worst session, and the realized loss per unit wagered, which stays near the house edge (unit-tested).
- **Graded decisions at the table:** the five-number bet (its extra 2.63% edge) and, in the campaign boss, staying within the stated bet-size plan.

## Craps (`src/games/craps`)

- Dice sums are counted from the 36 outcomes. Every house edge is an exact fraction: P(point p before a 7) = ways(p)/(ways(p) + 6); pass line 244/495 to win, edge 7/495 ≈ 1.414%; don't pass (bar 12) edge 3/220 ≈ 1.364%; odds bets 0% (true odds); place 6/8 1/66, place 5/9 4%, place 4/10 1/15; field (2:1 on 2 and 12) 1/18; big 6/8 1/11; hard 6/8 1/11; hard 4/10 1/9; yo and any craps 1/9; any seven 1/6. A 500,000-round pass-line simulation is checked against its CI.
- **Graded decisions:** pass, don't pass, odds and place 6/8 count as sound bets; any other bet's EV loss = (its edge − the pass-line edge) × amount in table-minimum units.
- **Bankroll simulator:** craps pass-line bets are modeled as win/lose with the exact pass-line EV (a simplification of the push-free line bet).

## Casino Night and the certificate

The final level offers six tables. Each table's edge with best play is computed (the two blackjack tables from the strategy model, baccarat by enumeration, roulette and craps exactly). Choosing a table within 1.2 points of the best available edge counts as a good choice; otherwise the EV loss is the edge difference × 10 rounds. All decisions at the tables are graded as in the individual games; the loss limit carries across sessions. The certificate shows stats read from local progress only.

## Grading decisions

- **Baccarat bets** are graded against Banker. EV loss per bet = (EV_Banker − EV_choice) × bet / table minimum. Player is within 0.25% per unit of Banker and counts as a sound choice; Tie and side bets count as mistakes. A side bet's EV loss is its full negative EV (not making it is EV 0).
- **Blackjack decisions** are graded against the strategy table for the table's rules: EV loss = EV(best legal action) − EV(chosen action) for the hand's chart cell, times the hand's bet in table-minimum units. Choices within 0.0005 of the best count as correct. Taking insurance is graded by its EV given the cards in view; a side bet's EV loss is its full house edge.
- **Drills** use a per-spot weight for spaced repetition: a miss sets w → min(8, 2w + 1); a correct answer sets w → max(1, 0.6w). Spots are drawn in proportion to weight; spots with w > 1.05 are "weak spots".

## Campaign stars

Stars are computed from the decision log only (`src/features/campaign/grading.ts`), never from chips:
★ = the level's completion objective **and** at least 50% of graded decisions right; ★★ = ★ plus the accuracy objective; ★★★ = ★★ plus the bonus objective. Below 50% a run earns no stars, so it can't unlock the next level (stars already earned are kept: progress stores the best run). A level with no graded decisions counts as 100% accurate. Using a hint caps a run at ★★. The results screen shows the chip result next to decision quality (levels without chips show decision quality only), labels the difference between actual and expected chips as luck, and after a run without stars lists the missed decisions: what was chosen and the best choice.

## Campaign tiers, badges and ranks

Each world has up to three tiers: Beginner (every level from before the expansion), Intermediate and Advanced. A tier is a run of levels ending with its boss; a tier boss can require a number of stars earned in its own tier (`minTierStars`, `src/features/campaign/levels/index.ts`), counted on that tier's levels only. New tiers hang off the previous tier's boss, so no existing level's unlock rule changed. The world badge still counts Beginner levels only (so its meaning didn't change), and each new tier has its own badge, earned by clearing every level of the tier (★ or better). "Continue campaign" goes tier by tier: every world's Beginner levels, and Casino Night's first level, come before any Intermediate level. The rank thresholds (10%, 35% and 70%) are shares of the Beginner stars; stars from every tier count toward them, so adding tiers can only raise a rank. The Graduate certificate needs `cn-01`, as before; the Advanced certificate needs `cn-03`.

## Bankroll simulator

1,000 independent sessions of flat bets drawn from the bet's per-unit payoff distribution (from the game engine: exact for baccarat). Sessions stop betting once the bankroll can't cover a bet ("broke"). Bands are the 5th/25th/50th/75th/95th percentiles at 80 checkpoints. Expected loss is computed analytically as bet × number of bets × house edge.
