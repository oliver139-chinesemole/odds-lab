import { Link } from 'react-router-dom';
import { SITE_NAME } from '../config';
import { STATIC_META, usePageMeta } from '../seo';
import { STORAGE_KEY } from '../store/storage';

export default function Privacy() {
  usePageMeta(STATIC_META.privacy);
  return (
    <article className="prose-lab card mx-auto max-w-3xl">
      <h1 className="text-4xl font-bold">Privacy</h1>
      <p>
        {SITE_NAME} has <strong>no accounts, no tracking and no analytics</strong>. There is no server-side
        database: the site is a set of static files, and everything you do happens in your browser.
      </p>

      <h2>What is stored, and where</h2>
      <p>
        Your progress (lessons, quiz scores, drill results, campaign stars), your settings and your answer to
        the age question are saved in your browser's <code>localStorage</code> under one key,{' '}
        <code>{STORAGE_KEY}</code>. It never leaves your device. Other browsers and devices don't see it, and
        neither do we.
      </p>
      <p>
        So the site works offline, your browser also keeps a copy of the site's own files (code, styles,
        icons). That copy holds none of your data.
      </p>
      <p>
        A hidden debug mode used for playtests (turned on by adding <code>?debug=1</code> to the address)
        keeps a list of your graded decisions in this browser tab's <code>sessionStorage</code> until the tab
        closes or <code>?debug=0</code> turns it off. It is off unless someone turns it on.
      </p>

      <h2>Export or delete your data</h2>
      <ul>
        <li>
          <strong>Export:</strong> on the <Link to="/progress">Progress page</Link>, choose “Export JSON” to
          download everything that's saved.
        </li>
        <li>
          <strong>Delete progress:</strong> on the same page, choose “Reset progress”.
        </li>
        <li>
          <strong>Delete everything</strong> (including settings and the age answer): clear this site's data
          in your browser settings.
        </li>
      </ul>

      <h2>Things that do leave your browser</h2>
      <ul>
        <li>
          Loading the site: your browser requests the files from GitHub Pages, which hosts them. GitHub's own
          privacy statement covers its servers.
        </li>
        <li>
          The “Report a problem” link opens a GitHub issue form, pre-filled with the page address, the current
          hand or session number, and your browser name. Nothing is sent unless you choose to submit that
          issue.
        </li>
      </ul>
    </article>
  );
}
