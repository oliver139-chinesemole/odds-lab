# Odds Lab redesign: "Midnight Card Club"

This file explains the December 2026 UI redesign of Odds Lab: why it happened, what changed, where everything lives, the rules it must keep, and how it was checked. Read it together with `docs/AGENT_HANDOFF.md`, whose rules (compute, don't copy; stars only from the decision log; no `Math.random`; content audit; noreply commits; HTTPS push) all still apply.

- **Live site:** https://oliver139-chinesemole.github.io/odds-lab/
- **Repository:** https://github.com/oliver139-chinesemole/odds-lab
- **Shipped in:** `52857ec` (foundation checkpoint) and `80a81e0` (full rollout), on `main`, 2026-12-10. CI and the deploy both passed, and the live smoke suite passed 9 of 9.

---

## 1. Why

Oliver's feedback: the UI was "way too boring… too white/black, I don't want to stay on the website for long." The redesign spec ("Make it fun to stay") asked for the feel of a polished mobile game. That meant warm color, animation and a mascot who's always around, without imitating gambling design.

**It changed only the look and feel.** No engines, probability code, grading, level objectives or worker tasks were changed.

## 2. How it was done

1. **Style tile (step A).** A dev-only route `/styleguide` showing:
   - colors (with live-computed contrast ratios)
   - type, buttons and cards
   - Ace in all moods and poses
   - map nodes and a table corner

   There are also four mocked screens built from real components with real engine data: Home, the Blackjack map, a blackjack hand with feedback, and a 3★ results screen. All were screenshotted at phone and desktop sizes in both themes into `docs/img/redesign/`.

2. **Feedback round.** Oliver asked for "more cute and brighter… all of those". Round 2:
   - **Brighter:** the palette lifts from dark midnight to vivid twilight violet with colored glows, and the world colors are more saturated.
   - **Cuter:** Ace got big sparkly eyes, rosy cheeks, a small open smile and bean feet, and labels became white "sticker" shapes.
   - **More premium:** gold-gradient buttons with a sheen, gold-foil borders, a gold ribbon banner, and gold stitching on table rails.

   Oliver approved it ("this is great").

3. **Rollout (step B).** Foundation first (tokens, fonts, shell, Ace, sounds), then the screens. Two parallel helpers took the game tables and the content pages, with strictly separate files.
4. **Verify and ship (step C).** All tests, an accessibility sweep in both themes with reduced motion on and off, Lighthouse, the bundle budget, then a push to `main` (which deploys) and the live smoke suite.

## 3. What changed

### Look

- **Two themes, same token names.** "Twilight" (dark, default; page `#2a1f63`) and "Sunny cream" (light; page `#fff8ec`).
  - The old names (`bg`, `surface`, `surface-2`, `ink`, `muted`, `best`, `mistake`, `accent`, `felt`…) were kept, so every existing component picked up the new look.
  - New tokens: `rail`, `gold-fill`, `gold-light`, `gold-deep`, `on-accent`, `pop-1`…`pop-4`, and `world-1`…`world-3`.
- **Per-world palettes** via `data-world="<id>"` on any wrapper. Each world has a vivid main color, an accent and a deep color (where text sits).

  | World        | Main color    |
  | ------------ | ------------- |
  | Basics       | chalk green   |
  | Baccarat     | lacquer red   |
  | Roulette     | burgundy-rose |
  | Blackjack    | emerald       |
  | Hold'em      | sapphire      |
  | Craps        | tangerine     |
  | Casino Night | purple neon   |

- **Fonts:** Fredoka for headings and Nunito for body text. Both are self-hosted as Latin-only subsets (68.8 KB together), preloaded, and precached by the service worker.
- **Surfaces:**
  - big radii, pill-shaped buttons you can press
  - white "die-cut sticker" labels and gold-foil borders on special panels
  - a gold ribbon banner
  - faint suit symbols in the background
  - textured felt with a stitched walnut rail on tables

### Ace, the mascot

- A friendly poker chip wearing a dealer's visor (original design). One SVG made of parts:
  - **8 moods:** happy, thinking, proud, surprised, encouraging, celebrating, sleepy, teaching
  - **6 poses:** idle, wave, point, thumbsUp, cheer, shuffle

  The visor takes the current world's color.

- **Where he appears:**
  - the Home hero, with a greeting based on progress
  - the world map, standing at your current level and walking to the next one after a clear
  - level intros, as a paged dialogue with typing
  - drill and lesson feedback: thumbs-up or encouraging, never mocking
  - results: encouraging for 1★, proud for 2★, celebrating for 3★
  - loading states (shuffling cards), the 404 page (holding a map upside down) and empty states

  On Responsible Gambling he appears only in a calm, supportive pose.

- **Visor wardrobe:** each world's mastery badge unlocks that world's visor, chosen on `/progress`.
  - It's stored as one new optional field, `progress.aceStyle`.
  - `sanitizeProgress` keeps it only if the matching badge is earned.
  - Nothing is bought or random.

### Screens

- **Shell:**
  - a blurred header with Ace's head and the gold wordmark
  - a player badge: total ★ and a rank computed from stars (Rookie → Regular → Sharp → Odds Master, never stored)
  - a phone tab bar: Home, Campaign, Practice, Explorer, Progress
  - a new `/practice` page
  - page transitions with the View Transitions API, where the browser supports it
- **Home:**
  - the hero scene: a lamp over a felt table, with Ace waving, a glowing "Continue campaign" button, and "What to expect at a real table"
  - world tiles with ★ progress rings, the learning path, and "Quick play" two-minute drills
- **Campaign map:** a winding illustrated road with chip-shaped levels.
  - Stars sit on stickers under each level, locked levels are grayed out with a padlock, and the current level has a gold ribbon.
  - The boss sits on a platform showing the stars it needs.
  - The map auto-scrolls to your level. Underneath it is still an ordered list of real links.
  - **After a clear, Ace walks along the road** to the next level with small hops (about 350 ms per level, never more than 1.6 s), and the road lights up behind him. The walk uses Web Animations API keyframes that move only `transform`, sampled from the same curve the road is drawn with (`walk.ts`, `roadSegments()` in `layout.ts`). There's no walk under reduced motion.
  - **Every world has its own scenery:**
    - Basics: chalkboards with chalk drawings
    - Baccarat: lacquered tables, a shoe and the dealer's paddle; no bead road
    - Blackjack: felt islands and a card shoe
    - Hold'em: felt with community cards and a dealer button
    - Roulette: a still wheel and part of the number layout
    - Craps: dice pairs, the rail, the stick and the puck
    - Casino Night: a neon chandelier and lamp; no slot machines

    All of it is static and lazy-loaded at about 1 KB gzipped per world.
- **Level runner:**
  - intros are Ace's dialogue, with "Start level" always visible
  - drill feedback slides up in mint or coral, with a session-only streak ("🔥 5 in a row")
  - results: stars pop in, a decision-quality ring, and **Luck vs Skill side by side, bigger than before**
- **Tables** (all five):
  - felt text printed from the active rules or engine constants
  - new card faces and backs, with a 3D flip on deal
  - stacked chips
  - a roulette wheel that turns to the pocket the engine already chose
  - dice that tumble onto the engine's roll
  - glassy panels for the odds and EV overlays
- **Pages:**
  - lessons: world-colored headers, demos framed as "lab stations", quizzes as flip cards with Ace's reaction
  - game hubs: a much more visible house-edge card
  - Explorer: tool cards whose results count up
  - Bankroll: the new palette, with sample evenings drawing in
  - Progress: a trophy room
  - Certificate: a gold seal (still black ink when printed)
  - Age gate, Responsible Gambling, Privacy and About: calm and serious

### Sound and feedback

- A synthesized Web Audio set with no audio files: card flick, chip clack, correct chime, a soft "bonk" for mistakes, star pop, level clear. On phones, a correct decision also gives a 10 ms vibration.
- All of it follows the existing sound setting.
- **Confetti** (`canvas-confetti`, a lazy 4.1 KB chunk) fires only for a new ★★★ or a boss clear, and never with reduced motion.

## 4. Rules the redesign must keep (from spec §5–§6)

1. **Celebrate decisions, never winnings.** A won hand looks exactly like a lost one, so no "BIG WIN" banners, coin showers or win sounds. The redesign removed green/red result coloring in four places to enforce this.
2. **Nothing gamble-y:** no slot-machine reels, near-miss effects, jackpot counters, loot boxes, random rewards, currencies, energy, countdowns or "come back tomorrow" streaks. The decision streak resets every session.
3. **The age gate's two choices keep equal weight.**
4. **Honesty gets more visible, not less:** luck vs skill on results, house-edge banners, the bankroll simulator.
5. **Reduced motion:** every animation class is named `anim-*`, and one CSS rule turns them all off when the setting (or the system preference) asks.
6. **No flashing faster than 3 times per second.** The glow pulse runs on a 2.4 s cycle.
7. **Theme tokens only** in components. Raw hex is allowed only inside game-piece artwork: cards, chips, dice, the craps puck, the dealer button, and roulette's real red/black pockets. World colors come from `data-world`.
8. **All art is original inline SVG.** No casino brands, stock photos or copied characters.
9. **Logic doesn't change.** Animations only display results the engine already computed.
10. **Animate only `transform` and `opacity`** on HTML elements, or the whole `<svg>`. See problem 1 in section 7.

## 5. Where things live

```
src/design/club.css            tokens, themes, world palettes, buttons, cards, foil, stickers, ribbon,
                               felt, map road, mascot part colors, all anim-* keyframes, reduced-motion rule
src/design/club-tables.css     table styles (card flip, chips, dice tumble, betting spots, HUD panels)
src/design/club-pages.css      lesson, quiz, Explorer, Bankroll, Progress, certificate and page styles
src/design/fonts.css           Fredoka + Nunito, Latin-only @font-face from the @fontsource-variable packages
src/design/worlds.ts           world ids, totalStars, rankOf (computed rank)
src/design/visors.ts           which badge unlocks which visor
src/design/celebrate.ts        confetti (lazy, reduced-motion aware)
src/components/mascot/Ace.tsx  Ace (moods, poses, world visor, aceStyle) and AceHead
src/features/campaign/Coach.tsx  AceAvatar and CoachBubble (thin wrappers around Ace)
src/content/ace.ts             Ace's lines outside the level data (numbers need content-audit entries)
src/components/club/           Shell (player badge), Home pieces, GamePieces (map nodes, progress ring,
                               cards, chips, felt table), TablePieces (felt print, wheel, dice), Feedback
                               (feedback card, streak, dialogue), Results, Icons
src/components/pages/          CountUp, Trophies
src/features/campaign/map/     WorldMap, layout geometry (roadSegments, awayFromRoad), walk.ts (Ace's walk),
                               scenery/ (one lazy file per world, registered in scenery/index.ts)
src/components/Layout.tsx      header, Menu panel, phone tab bar, footer
src/pages/Practice.tsx         the Practice page
src/pages/dev/Styleguide.tsx   DEV ONLY style tile and mocks (/styleguide, not in the production build)
src/store/sound.ts             playSound(flick|clack|chime|bonk|pop|clear), haptic(), playTone(good)
vite.config.ts                 font preload plugin; PWA manifest colors
docs/CREDITS.md                font and library credits
docs/img/redesign/             style tile and mock screenshots (JPEG)
docs/img/before/, after/       README before/after screenshots
scripts/redesign-screenshots.mjs, before-after.mjs, screenshots.mjs
```

## 6. How it was checked

| Check                                                    | Result                                                                                                                                                                             |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit tests                                               | 323 passing, including new tests for the rank, the rule-printed felt text, visor unlocks, roulette wheel order, Ace's walk and scenery coverage                                    |
| End-to-end tests                                         | 38 passing, including Ace's walk with and without reduced motion                                                                                                                   |
| Accessibility (axe-core)                                 | No serious or critical violations on 34 routes (including every world's map), both themes, reduced motion on and off, plus the interactive states                                  |
| Text contrast                                            | Every pair ≥ 4.5:1 in both themes (lowest: gold text on cream 4.83, white on felt 4.71)                                                                                            |
| Lighthouse, returning visitor (mobile, simulated 4× CPU) | Home 96, Blackjack map 99, hubs 93–96 (roulette 93, craps 94, the rest 96); maps after the scenery: Blackjack 99, Roulette 99, Craps 100, Basics 100; accessibility 100 everywhere |
| Lighthouse, first visit (live, median of 3, 2026-12-11)  | Home 99, Blackjack map 99, Craps map 99; hubs: blackjack 99, poker 99, baccarat 99, roulette 97, craps 99; accessibility 100 everywhere                                            |
| Bundle budget (vs `caff343`)                             | Gzipped JavaScript +28.0 KB (budget +45), fonts +67.2 KB (budget +150)                                                                                                             |
| Production build                                         | The style tile isn't included                                                                                                                                                      |
| Live smoke suite                                         | 9 of 9 passing after deploy                                                                                                                                                        |

## 7. Problems found and fixed

1. **Endless animations wrecked performance.**
   - Home scored 70 with 10.2 s of blocking time. With reduced motion the same page scored 99, which pointed at the animations.
   - Cause: Ace's bob and blink animated groups inside the SVG, and the button glow animated `box-shadow`. Both repaint on the main thread every frame, and Lighthouse's CPU slowdown turns those frames into long tasks.
   - Fix:
     - the bob now moves the whole `<svg>` (compositor-friendly)
     - the blink is stepped, so it repaints only when it blinks
     - the wave and sparkles play a few times, then stop
     - the glow is a separate ring that animates only transform and opacity
   - Result: 93–99 with full motion.
2. **The player badge's spoken name didn't contain its visible text** (WCAG 2.5.3). The fix builds the name from the visible text plus hidden words.
3. **Light suit colors in the card picker** fell below 4.5:1 on the brighter violet. They were lightened for the dark theme.
4. **The gold buttons' hover sheen escaped onto the page.** Buttons built with `btn-primary` don't carry the `btn` class, so they never got the clipping rule. The sheen is now part of the button's background, so nothing needs clipping.
5. **An axe check failed now and then** because it measured a feedback card mid fade-in. The check now waits for one-off animations to finish.
6. **The map scenery stopped at hard edges on desktop.** It now draws three map-widths wide and fades out at the sides.
7. **The first mock had too-dark tiles and invisible empty stars on white stickers.** Tiles gained a dark wash under the text, and stars on stickers use the sticker's ink.
8. **Ace's move on the map animated `left` and `top`** (layout and paint every frame, against rule 10), and he slid in a straight line across the scenery. He now walks along the road with transform-only keyframes.
9. **First visits to four game hubs scored 83–88.**
   - Cause: the age gate's paragraph is the largest paint on a first visit. The page behind it (inert and covered) was rendering too, so its Learn tab started downloading charts and KaTeX (about 200 KB) in the same render. Lighthouse counted those downloads against the first paint.
   - The age-gate blur and the web-font swap were both tested and ruled out.
   - Fix: while the gate is up, the page behind it isn't rendered. It renders as soon as the visitor answers.

## 8. Open items

- **First-visit Lighthouse: done** (2026-12-11, live, median of 3).
  - Home 99, the Blackjack and Craps maps 99.
  - Hubs: blackjack, poker, baccarat and craps 99; roulette 97.
  - Accessibility 100 on every page. Before the age-gate fix (problem 9), four hubs scored 83–88.
- **Scenery and walk: done.** Every world has its own scenery, and Ace walks along the road with transform-only keyframes.
- **Playtest kit: updated** for the new UI (`docs/PLAYTEST.md`). The sessions themselves are still Oliver's to run, and they're the best way to find out whether the new design makes people want to stay.
- **Installed copies** of the app show "A new version is available" and update when the user taps Reload. `npm run verify:pwa-update` confirmed this after the last deploy.
