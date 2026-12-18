import { useQuery } from '@tanstack/react-query';
import { getHealthLive, getHealthReady } from '../api/health.js';
import { Button } from './ui/Button.jsx';
import { Card } from './ui/Card.jsx';
import { StatusBadge } from './ui/StatusBadge.jsx';

function resolveBadge(query, readyLabel, errorLabel) {
  if (query.isPending || query.isFetching) {
    return { variant: 'neutral', label: 'Checking...' };
  }
  if (query.isError) {
    return { variant: 'warn', label: errorLabel };
  }
  return { variant: 'ok', label: readyLabel };
}

export function SystemStatusCard() {
  const liveQuery = useQuery({
    queryKey: ['health', 'live'],
    queryFn: ({ signal }) => getHealthLive({ signal }),
    retry: false,
    refetchOnWindowFocus: false,
  });

  const readyQuery = useQuery({
    queryKey: ['health', 'ready'],
    queryFn: ({ signal }) => getHealthReady({ signal }),
    retry: false,
    refetchOnWindowFocus: false,
  });

  const liveBadge = resolveBadge(liveQuery, 'Reachable', 'Unavailable');
  const readyBadge = resolveBadge(readyQuery, 'Ready', 'Not ready');

  const isChecking = liveQuery.isFetching || readyQuery.isFetching;

  function handleRecheck() {
    liveQuery.refetch();
    readyQuery.refetch();
  }

  return (
    <Card aria-labelledby="system-status-heading">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 id="system-status-heading" className="text-base font-semibold text-ink">
            Platform API Connectivity
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Verifies Vite proxy integration against the backend operational endpoints under{' '}
            <code className="rounded bg-surface-subtle px-1.5 py-0.5 text-xs text-ink">
              /api/v1
            </code>
            .
          </p>
        </div>

        <Button variant="secondary" onClick={handleRecheck} disabled={isChecking}>
          {isChecking ? 'Checking...' : 'Recheck status'}
        </Button>
      </div>

      <dl
        aria-live="polite"
        className="mt-5 grid grid-cols-1 gap-3 border-t border-border-subtle pt-4 sm:grid-cols-2"
      >
        <div className="flex items-center justify-between rounded-lg bg-surface-subtle px-4 py-3">
          <dt className="text-sm font-medium text-ink">
            API Liveness
            <span className="block text-xs font-normal text-ink-subtle">
              GET /api/v1/health/live
            </span>
          </dt>
          <dd>
            <StatusBadge variant={liveBadge.variant} label={liveBadge.label} />
          </dd>
        </div>

        <div className="flex items-center justify-between rounded-lg bg-surface-subtle px-4 py-3">
          <dt className="text-sm font-medium text-ink">
            Database Readiness
            <span className="block text-xs font-normal text-ink-subtle">
              GET /api/v1/health/ready
            </span>
          </dt>
          <dd>
            <StatusBadge variant={readyBadge.variant} label={readyBadge.label} />
          </dd>
        </div>
      </dl>

      {(liveQuery.isError || readyQuery.isError) && (
        <p className="mt-3 text-xs text-ink-subtle">
          Backend services are not reachable yet. Start the Express API server on the configured
          proxy target to verify live readiness.
        </p>
      )}
    </Card>
  );
}
