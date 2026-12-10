# Methodology

How each number shown in Odds Lab is computed. The rule throughout: **compute, don't copy**. Exact values come from enumeration or recursion; when that isn't practical, Monte Carlo simulation is used and the sample size and 95% confidence interval are shown. Reference values from the build spec (§11) are reproduced by unit tests, not typed into the UI.

## Shared foundations (`src/core`)

- **Randomness.** Every random event uses `mulberry32`, a seeded 32-bit PRNG (`src/core/rng.ts`). Shuffles are Fisher–Yates. The seed is shown as "Hand #XXXXXXXX" / "Shoe #…", so any deal can be replayed. ESLint forbids `Math.random`.
- **Exact counts.** `nCr` and factorials use `BigInt`; probabilities stay as exact fractions `{numerator, denominator}` and become decimals only for display.
- **Confidence intervals.** Simulated proportions use the Wilson score interval (95%); simulated means use the normal approximation from running sums. A 95% interval misses the true value about 1 time in 20 by design; the UI says so where simulated values are compared with exact ones.
- **Heavy work** runs in a Web Worker (`src/workers`), with progress reporting and cancellation (worker termination).

## Probability Basics

Lesson numbers are derived in each lesson's "Show the math" panel (e.g. P(two aces) = 4/52 · 3/51 = 1/221; roulette single number EV = −1/37). Demos are seeded simulations. The claim that "a run of 6+ of one color is very likely in 200 spins" is checked by a unit test (simulation, 5,000 sessions).

## Baccarat (`src/games/baccarat`)

- **Rules.** Standard punto banco: naturals on 8–9, Player draws on 0–5, Banker follows the standard tableau (`bankerDraws`). Banker wins pay 0.95:1 (5% commission), Tie pays 8:1, Player/Banker bets push on a tie, Pair side bets pay 11:1.
- **Exact probabilities** (`enumerateBaccarat`): every ordered card sequence from an n-deck shoe is enumerated by point value without replacement. Terminal 4- and 5-card sequences are weighted by the number of 6-card sequences that extend them, so all weights share the denominator N(N−1)…(N−5). For 8 decks this is ≈4.98·10¹⁵ < 2⁵³, so integer sums are exact in IEEE doubles. Results (8 decks): Banker 45.8597%, Player 44.6247%, Tie 9.5156%; house edges 1.0579%, 1.2351%, 14.3596%. These match §11 to 4 decimal places (unit test).
- **Pair side bet:** P(first two cards share a rank) = (4d − 1)/(52d − 1) = 31/415 for 8 decks; EV at 11:1 = −43/415 ≈ −10.36%.
- **Simulation check:** 1,000,000 hands from a continuously dealt shoe (reshuffled at a cut card 14 cards from the end). The unit test requires each outcome's 95% CI to contain the exact value and the run to finish in under 3 s. Across seeds 1–5 at 4M hands every |z| < 1.1 (no detectable bias); a different seed once produced a 2.2σ deviation, which is expected occasionally at 95%.
- **Scoreboard simulation:** full shoes are dealt and the longest same-winner streak (ties ignored) and the result after 3+ Banker wins are tallied.

## Grading decisions

- **Baccarat bets** are graded against Banker. EV loss per bet = (EV_Banker − EV_choice) × bet / table minimum. Player is within 0.25% per unit of Banker and counts as a sound choice; Tie and side bets count as mistakes. A side bet's EV loss is its full negative EV (not making it is EV 0).
- **Drills** use a per-spot weight for spaced repetition: a miss sets w → min(8, 2w + 1); a correct answer sets w → max(1, 0.6w). Spots are drawn in proportion to weight; spots with w > 1.05 are "weak spots".

## Campaign stars

Stars are computed from the decision log only (`src/features/campaign/grading.ts`), never from chips:
★ = the level's completion objective; ★★ = ★ plus the accuracy objective; ★★★ = ★★ plus the bonus objective. Using a hint caps a run at ★★. The results screen shows the chip result next to decision quality, and labels the difference between actual and expected chips as luck.

## Bankroll simulator

1,000 independent sessions of flat bets drawn from the bet's per-unit payoff distribution (from the game engine: exact for baccarat). Sessions stop betting once the bankroll can't cover a bet ("broke"). Bands are the 5th/25th/50th/75th/95th percentiles at 80 checkpoints. Expected loss is computed analytically as bet × number of bets × house edge.
