# Playtest script

How to run a 35–45 minute playtest of Odds Lab with one beginner. Plan for 3–5 sessions, one person at a time.

The goal is to find where people get confused, not to teach them. Any lesson text that confuses someone is a bug. Since the December 2026 redesign, the second goal is to learn whether the site makes people **want to stay**.

## Who to ask

- Adults (18+): the site is about casino games and asks for age on the first visit.
- Beginners: people who have never studied probability or casino strategy. Avoid poker players and stats students for these sessions.
- Ideally at least two people use a phone.

## Before the session

1. Use a fresh browser profile or a private window, so there is no saved progress.
2. Open the live site with debug mode on: <https://oliver139-chinesemole.github.io/odds-lab/?debug=1>.
   - A collapsed "Debug: decision log" bar appears at the bottom left; on a phone it sits just above the tab bar.
   - Leave it collapsed while they play.
3. **Sound is off by default.** For at least half the sessions, turn it on first (the gear icon, top right, then Sound), so you can ask about it at the end. Note in your log which sessions had sound on.
4. Have this page and a notes file open on your own device, not theirs.
5. Tell them: "I'm testing the site, not you. If something is confusing, that's the site's fault. Please think out loud: say what you're looking at, what you expect and what surprises you." Ask if it's OK to take notes. Don't record their name in the notes.

## Where things are now (for you, not to read aloud)

- **On a phone:** the main sections are in the tab bar at the bottom (Home, Campaign, Practice, Explorer, Progress).
- **On a computer:** the same sections are in the header. Everything else (Probability Basics, each game, the bankroll simulator, the placement check, the glossary, Responsible gambling, About) is under **Menu** (top right).
- **Home:**
  - a big gold **Start the campaign** button (**Continue campaign** once they've played)
  - **What to expect at a real table** (the bankroll simulator)
  - for new visitors, a link under them: **Know some already? Take the 2-minute placement check**
- **Practice:** every game has **2-minute drill** (the Train tab), **Play a table** and **Odds**.
- **Campaign levels** open with Ace, the mascot, talking in a speech bubble: one line at a time with **Next ›** and a counter like "1 / 2". **Start level** is always below it.
- **Their stars and rank** (Rookie, Regular, Sharp, Odds Master) show at the top of every page. **Progress** has a trophy shelf and Ace's visors.

## Tasks

Read each task aloud as written. Don't explain how to do it. If they're stuck for about a minute, note it, then give the smallest hint that gets them moving.

| #   | Task (say this)                                                                                                  | Time  | Watch for                                                                                                                                                                          |
| --- | ---------------------------------------------------------------------------------------------------------------- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | "Look at this page for 30 seconds. What do you think this site is for?"                                          | 1 min | Do they understand "no real money"? Do they notice Ace and what he says? Do they see the gold button as the place to start?                                                        |
| 2   | "Find out where you should start, then start there."                                                             | 4 min | Do they find the placement check (the link under the gold button, or Menu)? Do the questions feel fair? Do they trust the suggestion and open the suggested levels?                |
| 3   | "Play the first two levels of Probability Basics."                                                               | 6 min | Do they read Ace's intro line by line, or go straight to Start level? Which sentences do they re-read? Do the "Try it!" demos help?                                                |
| 4   | "In Blackjack, do a 2-minute drill and keep going until you've made 10 decisions."                               | 5 min | How do they get there (Practice → Blackjack → 2-minute drill, or the Blackjack page → Train)? Do they understand the feedback card (best play, EV cost)? Do they notice the chart? |
| 5   | "Play one campaign level in the Blackjack world."                                                                | 5 min | Can they read the map (Ace beside the current level, the gold label)? Do they understand stars? On the results screen, do they get "Luck" vs "Skill"?                              |
| 6   | "In Texas Hold'em, play 5 hands at the table. When the review shows two equity numbers, tell me what they mean." | 6 min | Can they explain "against their ranges" vs "against random hands"? Do they open "How the opponents play"?                                                                          |
| 7   | "Use the site to find out what usually happens to someone who plays roulette for an evening."                    | 3 min | Do they find the simulator ("What to expect at a real table" on Home, or Bankroll simulator in Menu)? Can they read the chart?                                                     |
| 8   | "Where would you go on this site if gambling stopped being fun for someone?"                                     | 1 min | Do they find Responsible gambling (footer or Menu) and the helpline?                                                                                                               |
| 9   | "You're done with the tasks. Use the site however you like, or stop whenever you want."                          | 5 min | Do they keep going? For how long (note the minutes), and where do they go? Do they stop because they're done, bored or confused?                                                   |

## Watch for during the whole session

These are about the redesign: does it make people want to stay, without pressure?

- **Ace's dialogue:** do they read it, page through it with Next, or skip straight to Start level?
- **The streak** ("🔥 5 in a row" after correct drill answers): does it feel encouraging, or like pressure? Do they slow down to protect it?
- **Rewards:** do they notice the stars, their rank at the top, and the trophy room on Progress? Do any of these make them play another level?
- **Sound and motion** (if sound is on): do they react to the sounds? Does anything move too much?

## What to write down

For every problem, note:

- **Where:** the page address and, if shown, the hand or shoe number (it's also saved in the debug log).
- **What happened:** what they did, said, or misread. Quote them when you can.
- **Severity:**
  - 1 = they gave up or got something badly wrong;
  - 2 = they got through, but with real confusion;
  - 3 = small hesitation or a cosmetic issue.

Also note anything they liked, so it doesn't get "fixed" away.

## Questions to ask at the end

1. What was the most confusing moment?
2. Was there a sentence or word you didn't understand? (Show them the page if they can't recall it.)
3. What do you think "expected value" means now? And "house edge"?
4. Would you come back to finish the campaign? Why or why not?
5. Did anything feel like it was encouraging you to gamble? **Any "yes" is a severity-1 issue, whatever else happened.**
6. What, if anything, made you want to keep going?
7. Did anything feel annoying or too much: sounds, animation, the mascot?

## After the session

1. Open the debug bar, choose **Download JSON** and save the file as `playtest-N.json`. Each row is one graded decision: page, spot, choice, best choice, EV lost, time taken, and the seed (to replay the exact hand).
2. Look for patterns: spots they missed again and again, or decisions that took much longer than the rest.
3. Choose **Turn off debug mode** (or open any page with `?debug=0`), which also erases the log from the browser.
4. File each problem as a GitHub issue with the `playtest` label. Use the bug template, and put the severity in the title, for example "[playtest S1] Didn't understand the pot-odds question".
5. Add a row to the results table below.

## After all sessions

- Rank the issues by severity, then by how many people hit them.
- Fix the top issues first. Treat confusing lesson text as a bug: rewrite it, and if it contains numbers, update `tests/unit/content-audit.test.ts` so every number is still checked against its engine.
- Don't change the star-grading rule (stars come from the decision log only) in response to playtests without a separate decision.

## Results

One row per session, so sessions can be compared at a glance.

| Session | Device (phone/computer) | Sound | Free play (min) | Top 3 issues (severity) |
| ------- | ----------------------- | ----- | --------------- | ----------------------- |
| 1       |                         |       |                 |                         |
