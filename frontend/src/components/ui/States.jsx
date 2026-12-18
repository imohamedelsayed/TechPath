import { Button } from './Button.jsx';
import { Card } from './Card.jsx';

export const inputFieldClass =
  'mt-1.5 block w-full rounded-[var(--radius-md)] border border-border-strong bg-surface-elevated px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle shadow-2xs transition-all duration-150 hover:border-ink-subtle focus:border-brand focus:ring-2 focus:ring-brand/15 focus:outline-none';

export const filterFieldClass =
  'w-full rounded-[var(--radius-md)] border border-border-strong bg-surface-elevated px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle shadow-2xs transition-all duration-150 hover:border-ink-subtle focus:border-brand focus:ring-2 focus:ring-brand/15 focus:outline-none';

export function errorText(error) {
  if (error?.isNetworkError) {
    return 'We could not reach the server. Check that TechPath is running, then try again.';
  }
  if (error?.isTimeout) {
    return 'The request took too long. Please try again.';
  }
  if (error?.name === 'ApiError' && error.message) {
    return error.message;
  }
  if (error?.message) {
    return error.message;
  }
  return 'Something went wrong while completing this request. Please try again.';
}

export function LoadingState({ label = 'Loading TechPath…' }) {
  return (
    <div role="status" className="space-y-4 py-8">
      <div className="flex items-center gap-3 text-sm font-medium text-ink-muted">
        <span aria-hidden="true" className="h-2.5 w-2.5 animate-pulse rounded-full bg-brand" />
        <span>{label}</span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="h-28 animate-pulse rounded-[var(--radius-lg)] border border-border-subtle bg-surface-elevated/70" />
        <div className="h-28 animate-pulse rounded-[var(--radius-lg)] border border-border-subtle bg-surface-elevated/70" />
      </div>
    </div>
  );
}

export function ErrorState({ error, onRetry, action, title = 'We could not load this page' }) {
  return (
    <Card className="border-status-error-border bg-status-error-bg">
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-status-error-border bg-surface-elevated text-xs font-bold text-status-error"
        >
          !
        </span>
        <div>
          <h2 className="text-base font-semibold text-status-error">{title}</h2>
          <p className="mt-1.5 text-sm text-ink-muted">{errorText(error)}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            {onRetry && (
              <Button variant="secondary" size="sm" onClick={onRetry}>
                Try again
              </Button>
            )}
            {action}
          </div>
        </div>
      </div>
    </Card>
  );
}

export function MutationError({ mutation }) {
  if (!mutation?.isError) return null;
  return (
    <p
      role="alert"
      className="mt-3 rounded-[var(--radius-md)] border border-status-error-border bg-status-error-bg px-3.5 py-2.5 text-sm text-status-error"
    >
      {errorText(mutation.error)}
    </p>
  );
}

export function EmptyState({ title, children, action }) {
  return (
    <Card variant="subtle" className="relative overflow-hidden py-12 text-center">
      <div
        aria-hidden="true"
        className="bg-dot-grid grid-fade-mask pointer-events-none absolute inset-0 opacity-60"
      />
      <div className="relative">
        <div
          aria-hidden="true"
          className="mx-auto mb-3.5 flex h-10 w-10 items-center justify-center rounded-full border border-border-strong bg-surface-elevated text-ink-subtle shadow-2xs"
        >
          <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4">
            <circle cx="9" cy="9" r="5" stroke="currentColor" strokeWidth="1.5" />
            <path d="m13 13 3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </div>
        {title && <h2 className="text-base font-semibold text-ink">{title}</h2>}
        <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-muted">{children}</p>
        {action && <div className="mt-5">{action}</div>}
      </div>
    </Card>
  );
}
