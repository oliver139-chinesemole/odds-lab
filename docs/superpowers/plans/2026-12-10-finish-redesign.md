# Finish the Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Close the redesign's open items: Ace walks along the road with transform-only animation, six worlds get their own scenery, the playtest kit fits the new UI, and first-visit Lighthouse is measured (and fixed if needed).

**Architecture:**

- Pure geometry (`layout.ts` Bézier segments, `walk.ts` sampling) feeds a Web Animations API walk on Ace's wrapper, which only moves with `transform`.
- Scenery is one lazy-loaded SVG module per world, registered in its own `scenery/index.ts`, so the walk task and the scenery task never touch the same file.
- Docs are updated at the end.

**Tech Stack:** React 18, TypeScript, Vite, Vitest, Playwright, Lighthouse 13.8.0.

**Spec:** "Odds Lab: finish the redesign (open items from §8)", Oliver's brief of 2026-12-10, plus `docs/REDESIGN.md` and `docs/AGENT_HANDOFF.md`.

## Global Constraints

- Animate only `transform` and `opacity` (REDESIGN rule 10). Nothing is animated inside an SVG.
- Reduced motion: no walk, no hop, no scenery motion. Check the setting in code before any `animate()`.
- Colors come from `rgb(var(--world-1|2|3) / a)` only. Raw hex appears only inside card and chip artwork.
- Original inline SVG only. No slot machines, reels, "JACKPOT", "WIN", flashing, bead roads or scoreboard grids. Nothing flashes more than 3 times per second, and any pulse runs ≥ 2.4 s.
- No `Math.random`. No engine, grading or level-data changes.
- Bundle: each scenery chunk < 4 KB gzipped. Total JavaScript stays within +45 KB gzipped of `caff343` (464.5 KB, so ≤ 509.5 KB).
- Lighthouse, returning visitor, Blackjack map: ≥ 97. First visit: performance ≥ 90 and accessibility 100 on every listed page (median of 3).
- Commits use the noreply email, pushed over HTTPS. Push only at Finish.
- Subagents run no Playwright, Lighthouse, `vite preview` or `npm run build` (they clash on dist/ and ports). The lead runs those after each merge.

## Review Focus

1. **Window resized mid-walk:** Ace must still end exactly at the current level. The final position comes from layout, not from the last keyframe.
2. **StrictMode double mount / leaving mid-walk:** no second walk, no stray `finished` callback, and `lastSeen` stays correct.
3. **No walkable range** (first visit, current is level 0, or every level is done so `current === -1`): no Ace walk and no errors.
4. **Multi-level jump** (placement opened levels): total ≤ 1.6 s, and the lit road ends at the current level.
5. **Very short maps** (Casino Night has 1 level): scenery still draws at least one motif and never covers the level sticker.

---

### Task 0: Docs and file split (lead)

**Files:**

- Add: `docs/REDESIGN.md` (already written)
- Modify: `docs/AGENT_HANDOFF.md` §9, `README.md` Design section
- Create: `src/features/campaign/map/scenery/index.ts` (exports `SCENERY`, `GenericScenery`)
- Modify: `src/features/campaign/map/WorldMap.tsx` (import from `./scenery`)

- [ ] Link `docs/REDESIGN.md` from the handoff's file list and from the README Design section. Commit `docs: add redesign write-up`.
- [ ] Move `SCENERY` and `GenericScenery` into `scenery/index.ts` unchanged, and import them in WorldMap. Run `npx tsc -b` (clean). Commit `refactor: scenery registry in its own module`.
- [ ] Baseline Lighthouse (returning visitor) on `/campaign/blackjack` and `/campaign/craps` (generic scenery), recorded for tasks 2 and 3.

### Task 2: Ace walks along the road (subagent A)

**Files:**

- Modify: `src/features/campaign/map/layout.ts` (add `roadSegments`, rebuild `roadPath` on it)
- Create: `src/features/campaign/map/walk.ts`, `tests/unit/walk.test.ts`, `tests/e2e/map-walk.spec.ts`
- Modify: `src/features/campaign/map/WorldMap.tsx`

**Interfaces:**

- Produces:
  - `roadSegments(p: MapPoint[]): Bezier[]`, with `type Bezier = [MapPoint, MapPoint, MapPoint, MapPoint]`.
  - `walkSamples(points: MapPoint[], from: number, to: number, perSegment?: number): MapPoint[]`, where `from === to` returns `[]`.
  - `walkKeyframes(samples: MapPoint[], scale: number, hopPx?: number): Keyframe[]`, using only `transform: translate(x, y)` relative to `samples[0]`.
  - `walkDuration(segments: number): number`, which gives `min(350 * segments, 1600)` ms.

- [ ] Unit tests in `walk.test.ts`:
  - `walkSamples` starts at `points[from]` and ends at `points[to]`
  - every sample lies within 1 map unit of the curve (check against dense `roadSegments` sampling)
  - `from === to` returns `[]`
  - `walkDuration(1) === 350` and `walkDuration(9) === 1600`
  - keyframes contain no property other than `transform`
- [ ] Implement them, so `roadPath` and the walk share one curve. Unit tests pass.
- [ ] WorldMap:
  - Ace's wrapper is positioned at `from` and walks with `element.animate(walkKeyframes(...), walkDuration(...))`; the scale comes from one `ResizeObserver` (`width / MAP_W`).
  - He uses `pose="point"` while walking and `wave` on arrival.
  - `litTo` advances per node: one `animate()` per segment, chained on `finished`.
  - Animations are cancelled on unmount.
  - Reduced motion means no `animate()` call at all.
  - Remove the `left`/`top` transition.
- [ ] `tests/e2e/map-walk.spec.ts` (the lead runs it):
  - Visit the Blackjack map, complete a level by injecting progress plus an in-app navigation, and return. Ace's wrapper ends at the new current node.
  - With `reducedMotion: 'on'`, `document.getAnimations()` on Ace's wrapper is empty.
- [ ] Review Focus 1–4 are covered by the e2e test (end position after resize) and the unit tests (empty range, cap).

### Task 3: Scenery for six worlds (subagent B)

**Files:**

- Create: `scenery/basics.tsx`, `baccarat.tsx`, `poker.tsx`, `roulette.tsx`, `craps.tsx`, `casino-night.tsx`
- Modify: `scenery/index.ts`, `tests/unit/design.test.ts`, `scripts/redesign-screenshots.mjs`
- Output: `docs/img/redesign/maps/*.jpg`

**Interfaces:**

- Consumes: the `({ height }: { height: number }) => JSX` default export pattern from `scenery/blackjack.tsx`.
- Produces: `SCENERY: Record<WorldId, Scenery>` (no longer `Partial`).

- [ ] Test in `design.test.ts`: every `WorldId` has an entry in `SCENERY`.
- [ ] Six scenery files:
  - follow the motif table in the brief
  - static (no `anim-float`) unless the lead's baseline shows generic worlds already match Blackjack
  - draw at least one motif when `height` is small
  - stay outside the road's corridor, so stickers keep their contrast
- [ ] Map screenshots for 7 worlds × phone and desktop × dark and cream go to `docs/img/redesign/maps/`, taken against the dev server. Look at each one.
- [ ] Add `/campaign/<id>` for all seven worlds to `ROUTES` in `tests/e2e/a11y.spec.ts`. The lead runs the axe sweep in both themes.

### Task 4: Playtest kit (lead)

**Files:** `docs/PLAYTEST.md`

- [ ] Re-check every task's wording against the new UI: the tab bar, `/practice`, Ace's paged intro, and "What to expect at a real table".
- [ ] Add task 9 (free play, 5 min), the three watch-for notes and the two end questions from the brief. Keep question 5 as severity 1.
- [ ] Add a results table template: session, device, minutes in free play, top 3 issues by severity. Leave the star-grading rule unchanged.

### Task 1: First-visit Lighthouse (lead, last)

- [ ] After tasks 2–4 land: build for Pages and serve locally. Run Lighthouse with a fresh profile and storage reset (age gate showing), 3 runs each on Home, the Blackjack map, the Craps map and the five hubs. Report medians.
- [ ] Any page under 90 performance or 100 accessibility: find the cause (LCP or blocking time), fix it, and re-measure.
- [ ] Update the README row, `BUILD_REPORT.md`, `REDESIGN.md` §6 and §8, and `AGENT_HANDOFF.md` §8 item 2.

### Finish (lead)

- [ ] Typecheck, lint, unit and e2e tests all green.
- [ ] Push `main`, watch CI and the deploy, then run the live smoke suite (9/9) and `npm run verify:pwa-update`.
- [ ] Report to Oliver: what changed, the live link, before/after Lighthouse, one screenshot per world map, and anything not finished.
