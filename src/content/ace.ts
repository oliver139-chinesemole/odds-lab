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
  notFound: 'Hmm… this table doesn’t exist!',
  busy: 'Shuffling the numbers…',
};
