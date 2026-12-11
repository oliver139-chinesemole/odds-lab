// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErrorBoundary, RouteErrorScreen } from '../../src/components/ErrorBoundary';
import { reportIssueUrl, setSeed } from '../../src/store/diagnostics';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// These tests throw on purpose; stop jsdom from also printing them as uncaught.
window.addEventListener('error', (e) => e.preventDefault());

function Bomb(): never {
  throw new Error('kaboom');
}

let container: HTMLDivElement;
afterEach(() => container?.remove());

function mount(node: React.ReactNode) {
  container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => root.render(node));
  return container;
}

describe('error safety', () => {
  it('the top-level boundary shows a recovery screen with reload and report', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const el = mount(
      <ErrorBoundary>
        <Bomb />
      </ErrorBoundary>,
    );
    expect(el.textContent).toContain('Something went wrong');
    expect(el.textContent).toContain('kaboom');
    expect(el.querySelector('button')?.textContent).toContain('Reload');
    const report = el.querySelector('a')!;
    expect(report.textContent).toContain('Report this');
    expect(report.getAttribute('href')).toContain(
      'https://github.com/oliver139-chinesemole/odds-lab/issues/new?',
    );
    spy.mockRestore();
  });

  it('a page that throws inside the router shows the error screen instead of a blank page', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const router = createMemoryRouter([{ path: '/', element: <Bomb />, errorElement: <RouteErrorScreen /> }]);
    const el = mount(<RouterProvider router={router} />);
    expect(el.textContent).toContain('Something went wrong');
    spy.mockRestore();
  });

  it('the report link carries the page, seed and browser', () => {
    setSeed('blackjack shoe #4F2A9C01');
    const url = new URL(reportIssueUrl({ error: 'boom' }));
    const body = url.searchParams.get('body')!;
    expect(url.pathname).toBe('/oliver139-chinesemole/odds-lab/issues/new');
    expect(body).toContain('**Seed:** blackjack shoe #4F2A9C01');
    expect(body).toContain('**Page:**');
    expect(body).toContain('**Browser:**');
    expect(body).toContain('boom');
    expect(url.searchParams.get('labels')).toBe('bug');
  });
});
