/**
 * Ace's lines outside the campaign levels (redesign §2.2). Content, not components: any number
 * added here needs a content-audit entry.
 */
export const ACE_LINES = {
  homeNew: 'Hi, I’m Ace! I’ll show you the math behind every casino game. No real money, ever.',
  homeBack: (world: string) => `Welcome back! ${world} is waiting for you.`,
  homeDone: 'You’ve cleared every world. Want to chase a few more stars?',
  correct: ['Nice play!', 'That’s the one.', 'Exactly right.', 'Sharp!'],
  mistake: 'Close! Here’s the math…',
  results: {
    1: 'You finished it. Every run teaches you something.',
    2: 'Solid decisions. One more push for the third star?',
    3: 'Three stars! That’s how the math wants it played.',
  } as Record<1 | 2 | 3, string>,
  /** A run under the 50% floor (no stars). Replaces the level's outro, which may say "complete!". */
  notPassed: 'Not passed yet. Look over the calls below, then give it another go.',
  notFound: 'Hmm… this table doesn’t exist!',
  busy: 'Shuffling the numbers…',
  // Content pages (redesign §2.2, §3.6)
  tryIt: 'Try it! Change things and watch what happens.',
  quizDone: 'Lesson complete. Nice work!',
  quizRetry: 'Every try makes it stick. Want another go?',
  progressEmpty: 'Your trophy room is empty for now. Play your first level and it starts filling up!',
  wardrobe: 'Earn a world’s mastery badge and I’ll wear that world’s visor for you.',
  bankroll: 'Short evenings are mostly luck. Long ones follow the house edge.',
  placementIntro: 'A few quick questions, then I’ll suggest where to start.',
  responsible: 'If gambling stops being fun, you’re not alone. Help is free and confidential.',
  certificate: 'You did it. You know why the house wins, and how to make it win less.',
  certificateAdvanced: 'The deep end, done. You can price the bets most players never question.',
};
