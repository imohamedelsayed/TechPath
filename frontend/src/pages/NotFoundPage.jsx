import { Link } from 'react-router-dom';
import { Card } from '../components/ui/Card.jsx';

export function NotFoundPage() {
  return (
    <Card variant="glass" className="mx-auto max-w-lg py-12 text-center">
      <p className="font-mono text-xs font-semibold tracking-[0.18em] text-brand uppercase">404</p>
      <h1 className="mt-2 text-3xl font-bold text-ink">Page not found</h1>
      <p className="mt-2 text-sm text-ink-muted">
        The route you requested does not exist or may have moved.
      </p>
      <div className="mt-6">
        <Link
          to="/"
          className="inline-flex items-center justify-center rounded-[var(--radius-md)] bg-brand px-5 py-2.5 text-sm font-semibold text-brand-ink shadow-xs transition-colors hover:bg-brand-hover"
        >
          Return to TechPath overview
        </Link>
      </div>
    </Card>
  );
}
