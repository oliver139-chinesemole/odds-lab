import { Link } from 'react-router-dom';
import { SITE_NAME } from '../config';

export default function ResponsibleGambling() {
  return (
    <article className="prose-lab mx-auto max-w-3xl">
      <h1 className="text-3xl font-extrabold">Responsible gambling</h1>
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
      <div className="card not-prose">
        <p className="text-lg font-bold">United States</p>
        <p className="mt-1">
          National Problem Gambling Helpline:{' '}
          <a href="tel:18004262537" className="font-semibold text-best underline">
            1-800-GAMBLER
          </a>{' '}
          (1-800-426-2537), confidential and available 24/7.
        </p>
        <p className="mt-1">
          National Council on Problem Gambling:{' '}
          <a
            href="https://www.ncpgambling.org"
            target="_blank"
            rel="noopener noreferrer"
            className="text-best underline"
          >
            ncpgambling.org
          </a>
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
