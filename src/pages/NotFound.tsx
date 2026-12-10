import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl py-16 text-center">
      <h1 className="text-3xl font-extrabold">Page not found</h1>
      <p className="mt-3 text-muted">The chance of landing here was low, but not zero.</p>
      <Link to="/" className="btn-primary mt-6">
        Back to the lobby
      </Link>
    </div>
  );
}
