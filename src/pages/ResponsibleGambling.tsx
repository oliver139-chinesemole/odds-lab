import { Link } from 'react-router-dom';
import { SITE_NAME } from '../config';
import { STATIC_META, usePageMeta } from '../seo';
import { Ace } from '../components/mascot/Ace';
import { ACE_LINES } from '../content/ace';

export default function ResponsibleGambling() {
  usePageMeta(STATIC_META['responsible-gambling']);
  return (
    <article className="prose-lab card mx-auto max-w-3xl">
      <h1 className="text-4xl font-bold">Responsible gambling</h1>
      <p>
        {SITE_NAME} teaches how casino games work and why the numbers come out the way they do. No real money
        is ever involved, and fake chips have no real-world value and cannot be bought. If you choose to
        gamble with real money anywhere else, these facts matter more than any strategy.
      </p>

      <h2>No strategy beats a negative-EV game</h2>
      <p>
        In house-banked games (blackjack, baccarat, roulette and craps), every bet has a house edge. Good
        decisions can <strong>reduce</strong> that edge, but they cannot remove it. Over many bets, results
        move toward the expected loss. Betting systems such as Martingale change the <em>shape</em> of your
        results (many small wins, rare large losses) but never the average. A run of losses does not make a
        win "due."
      </p>
      <p>
        See it for yourself with the <Link to="/bankroll">“What to expect” bankroll simulator</Link>.
      </p>

      <h2>Warning signs of problem gambling</h2>
      <ul>
        <li>
          Spending more money or time than you planned, or needing bigger bets to feel the same excitement.
        </li>
        <li>Chasing losses: going back to win back money you lost.</li>
        <li>Lying to family or friends about how much you gamble.</li>
        <li>Borrowing money, selling things or missing bills to gamble.</li>
        <li>Feeling restless or irritable when you try to cut back.</li>
        <li>Gambling to escape problems, stress or low mood.</li>
        <li>Gambling getting in the way of work, school or relationships.</li>
      </ul>

      <h2>Habits that help</h2>
      <ul>
        <li>
          Treat gambling as paid entertainment. Decide in advance what you can afford to lose, and stop at
          that number.
        </li>
        <li>Set a time limit as well as a money limit.</li>
        <li>Never gamble with money for rent, bills or debts.</li>
        <li>Don’t gamble to recover losses or when upset, tired or drinking.</li>
      </ul>

      <h2>Get help</h2>
      {/* Calm and supportive only on this page: no game styling, no motion. */}
      <div className="not-prose mb-3 flex items-end gap-2">
        <Ace size={64} mood="encouraging" pose="idle" animate={false} />
        <p className="mb-2 rounded-2xl rounded-bl-sm border-[1.5px] border-border bg-surface2 px-3 py-2 text-sm">
          {ACE_LINES.responsible}
        </p>
      </div>
      <div className="not-prose rounded-[20px] border-[1.5px] border-border bg-surface2/50 p-4 sm:p-5">
        <p className="text-lg font-bold">United States</p>
        {/* Checked against ncpgambling.org in December 2026: NCPG's National Problem Gambling Helpline is
            1-800-MY-RESET (call, text or chat, 24/7); 1-800-522-4700 remains active. */}
        <p className="mt-1">
          National Problem Gambling Helpline: call or text{' '}
          <a href="tel:+18006973738" className="font-semibold text-best underline">
            1-800-MY-RESET
          </a>{' '}
          (1-800-697-3738), or{' '}
          <a
            href="https://www.ncpgambling.org/help-treatment/chat/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-best underline"
          >
            chat online
          </a>
          . Confidential, 24 hours a day, 7 days a week. The older number{' '}
          <a href="tel:+18005224700" className="text-best underline">
            1-800-522-4700
          </a>{' '}
          also still works.
        </p>
        <p className="mt-1">
          National Council on Problem Gambling:{' '}
          <a
            href="https://www.ncpgambling.org/help-treatment/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-best underline"
          >
            ncpgambling.org
          </a>
        </p>
        <p className="mt-1 text-sm text-muted">
          The helpline is not an emergency service. If you or someone else is in crisis, call 911 or 988.
        </p>
        <p className="mt-4 text-lg font-bold">Outside the US</p>
        <p className="mt-1">
          Please contact your local or national problem-gambling helpline, or ask your doctor or local health
          service for a referral.
        </p>
      </div>
    </article>
  );
}
