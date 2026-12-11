/**
 * What a bug report needs to reproduce a problem: the page, the current hand/session seed and the
 * browser. Tables call setSeed() as they render. Nothing here is stored or sent anywhere; it only
 * pre-fills a GitHub issue the user chooses to open.
 */
import { REPO_URL } from '../config';
import { noteSeed } from './sessionLog';

let currentSeed: string | null = null;

export function setSeed(label: string | null): void {
  currentSeed = label;
  noteSeed(label);
}

export function reportIssueUrl(opts: { title?: string; error?: string } = {}): string {
  const lines = [
    `**Page:** ${typeof location !== 'undefined' ? location.pathname + location.search : '(unknown)'}`,
    `**Seed:** ${currentSeed ?? '(none shown on this page)'}`,
    `**Browser:** ${typeof navigator !== 'undefined' ? navigator.userAgent : '(unknown)'}`,
  ];
  if (opts.error) lines.push(`**Error:** \`${opts.error.slice(0, 500)}\``);
  lines.push('', '**What happened?**', '', '', '**What did you expect?**', '');
  const params = new URLSearchParams({ title: opts.title ?? 'Bug: ', body: lines.join('\n'), labels: 'bug' });
  return `${REPO_URL}/issues/new?${params.toString()}`;
}
