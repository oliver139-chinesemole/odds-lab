import { Component, type ErrorInfo, type ReactNode } from 'react';
import { isRouteErrorResponse, useRouteError } from 'react-router-dom';
import { reportIssueUrl } from '../store/diagnostics';

export function ErrorScreen({ error }: { error?: unknown }) {
  const message =
    error instanceof Error
      ? error.message
      : isRouteErrorResponse(error)
        ? `${error.status} ${error.statusText}`
        : error
          ? String(error)
          : undefined;
  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center" role="alert">
      <h1 className="text-3xl font-extrabold">Something went wrong</h1>
      <p className="mt-3 text-muted">
        This page hit an unexpected error. Your saved progress is stored separately in your browser and is not
        affected.
      </p>
      {message && <p className="mt-3 break-words rounded-lg bg-surface2 p-3 font-mono text-sm">{message}</p>}
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button type="button" className="btn-primary" onClick={() => window.location.reload()}>
          Reload the page
        </button>
        <a
          className="btn-secondary"
          href={reportIssueUrl({ title: 'Bug: error screen', error: message })}
          target="_blank"
          rel="noopener noreferrer"
        >
          Report this
        </a>
      </div>
    </div>
  );
}

/** Errors thrown while rendering a route (React Router's errorElement). */
export function RouteErrorScreen() {
  return <ErrorScreen error={useRouteError()} />;
}

/** Last line of defense for errors outside the router. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: unknown }> {
  state = { error: null as unknown };
  static getDerivedStateFromError(error: unknown) {
    return { error };
  }
  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error('Odds Lab crashed', error, info.componentStack);
  }
  render() {
    return this.state.error ? <ErrorScreen error={this.state.error} /> : this.props.children;
  }
}
