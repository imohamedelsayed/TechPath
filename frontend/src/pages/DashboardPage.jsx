import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../api/client.js';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import {
  ErrorState,
  LoadingState,
  MutationError,
  filterFieldClass,
} from '../components/ui/States.jsx';

function StatIcon({ kind }) {
  if (kind === 'progress') {
    return (
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="h-4 w-4">
        <path
          d="M4 14.5 8 10.5l3 2.5 5-6"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (kind === 'topics') {
    return (
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="h-4 w-4">
        <circle cx="10" cy="10" r="6.5" stroke="currentColor" strokeWidth="1.5" />
        <path
          d="m7.5 10.2 1.7 1.7 3.4-3.6"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="h-4 w-4">
      <path
        d="M5 6.5h10M5 10h10M5 13.5h6.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function RecommendationEvidence({ item }) {
  const factors = Object.entries(item.scoreBreakdown || {});
  const gaps = [...(item.gaps || [])];

  return (
    <div className="mt-3 space-y-2.5">
      {item.reasons?.length > 0 && (
        <p className="text-xs leading-relaxed text-ink-muted">{item.reasons.join(' · ')}</p>
      )}
      <p className="font-mono text-[11px] text-ink-subtle">
        Starting point: {item.startingPoint || 'Track introduction'}
        {item.readiness?.level
          ? ` · readiness ${String(item.readiness.level).toLowerCase()} (${String(item.readiness.evidence || 'PROVISIONAL').toLowerCase().replaceAll('_', ' ')})`
          : ''}
      </p>
      {gaps.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-ink-subtle">Gaps:</span>
          {gaps.slice(0, 5).map((gap) => (
            <Badge key={gap} variant="warn">
              {gap}
            </Badge>
          ))}
        </div>
      )}
      {factors.length > 0 && (
        <div className="space-y-1.5 border-t border-border-subtle pt-2.5">
          {factors.map(([name, value]) => (
            <div key={name} className="grid grid-cols-[110px_1fr_auto] items-center gap-2 text-[11px]">
              <span className="truncate text-ink-muted capitalize">{name}</span>
              <div className="h-1.5 overflow-hidden rounded-full bg-surface-subtle">
                <div
                  className="h-full rounded-full bg-brand transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(0, Number(value.score) || 0))}%` }}
                />
              </div>
              <span className="font-mono text-ink-subtle tabular-nums">
                {value.score}% ({value.weight}w)
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function DashboardPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const dashboard = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => apiClient.get('/learning/dashboard'),
  });
  const tracks = useQuery({
    queryKey: ['tracks', undefined],
    queryFn: () => apiClient.get('/tracks'),
  });
  const recommendations = useQuery({
    queryKey: ['recommendations'],
    queryFn: () => apiClient.get('/tracks/recommendations'),
  });

  const [track, setTrack] = useState('');
  const create = useMutation({
    mutationFn: () => apiClient.post('/learning/roadmaps', { trackId: track }),
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['recommendations'] });
      if (result?.roadmap?.id) navigate(`/roadmaps/${result.roadmap.id}`);
    },
  });

  if (dashboard.isPending || tracks.isPending || recommendations.isPending) {
    return <LoadingState label="Loading your learning desk…" />;
  }

  const pageError = dashboard.error || tracks.error || recommendations.error;
  if (pageError) {
    return (
      <ErrorState
        error={pageError}
        onRetry={() =>
          Promise.all([dashboard.refetch(), tracks.refetch(), recommendations.refetch()])
        }
      />
    );
  }

  const data = dashboard.data;
  const catalog = tracks.data.tracks;
  const recs = recommendations.data.recommendations;
  const stats = data.statistics;

  return (
    <div className="animate-fade-up">
      <PageHeader
        grid
        eyebrow="Your learning desk"
        title="Good progress starts here"
        text="Your plan, recent wins, and the next useful step are all in one place."
        action={
          <Link
            to="/tracks"
            className="inline-flex items-center justify-center rounded-[var(--radius-md)] bg-brand px-4 py-2.5 text-sm font-semibold text-brand-ink shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:bg-brand-hover hover:shadow-sm"
          >
            Explore tracks
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-ink-muted">Learning progress</p>
            <span className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] border border-brand-border bg-brand-soft text-brand">
              <StatIcon kind="progress" />
            </span>
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-ink tabular-nums">
            {stats.progressPercent}%
          </p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-subtle">
            <div
              className="h-full rounded-full bg-brand transition-all duration-300"
              style={{ width: `${stats.progressPercent}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-ink-subtle">Across your active roadmap topics</p>
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-ink-muted">Topics completed</p>
            <span className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] border border-status-ok-border bg-status-ok-bg text-status-ok">
              <StatIcon kind="topics" />
            </span>
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-ink tabular-nums">
            {stats.completedTopics}
          </p>
          <p className="mt-3 text-xs text-ink-subtle">
            {stats.activeTopics > 0
              ? `${stats.activeTopics} currently in progress`
              : 'Mark topics as completed inside a roadmap'}
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-ink-muted">Skills tracked</p>
            <span className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] border border-border-subtle bg-surface-subtle text-ink-muted">
              <StatIcon kind="skills" />
            </span>
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-ink tabular-nums">
            {stats.skillsTracked}
          </p>
          <p className="mt-3 text-xs text-ink-subtle">
            {data.completedSkills.length} completed skill milestone
            {data.completedSkills.length === 1 ? '' : 's'}
          </p>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-ink">Your roadmaps</h2>
            <Link to="/progress" className="text-xs font-semibold text-brand hover:underline">
              View progress →
            </Link>
          </div>
          {data.roadmaps.length ? (
            <div className="mt-4 space-y-2.5">
              {data.roadmaps.map((item) => (
                <Link
                  key={item.id}
                  to={`/roadmaps/${item.id}`}
                  className="group flex items-center justify-between gap-3 rounded-[var(--radius-md)] border border-border-subtle bg-surface p-4 transition-all duration-150 hover:-translate-y-0.5 hover:border-brand hover:bg-brand-soft/60 hover:shadow-xs"
                >
                  <div>
                    <span className="font-mono text-[11px] font-semibold text-brand uppercase">
                      {item.track.category}
                    </span>
                    <p className="mt-0.5 font-semibold text-ink">{item.title}</p>
                  </div>
                  <span className="font-mono text-xs text-ink-subtle transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-brand">
                    Open →
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="mt-4 rounded-[var(--radius-md)] border border-border-subtle bg-surface-subtle/80 p-5">
              <p className="text-sm text-ink-muted">
                Choose a track to create your first learning sequence.
              </p>
              <div className="mt-3 flex gap-2">
                <select
                  aria-label="Choose a track"
                  value={track}
                  onChange={(e) => setTrack(e.target.value)}
                  className={filterFieldClass}
                >
                  <option value="">Select track</option>
                  {catalog.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.title}
                    </option>
                  ))}
                </select>
                <Button disabled={!track || create.isPending} onClick={() => create.mutate()}>
                  {create.isPending ? 'Creating...' : 'Create'}
                </Button>
              </div>
              <MutationError mutation={create} />
            </div>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-ink">Recommended for you</h2>
            <Link to="/assessment" className="text-xs font-semibold text-brand hover:underline">
              Update placement →
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {recs.slice(0, 3).map((item) => (
              <Link
                key={item.id}
                to={`/tracks/${item.slug}`}
                className="block rounded-[var(--radius-md)] border border-border-subtle bg-surface p-4 transition-all duration-150 hover:-translate-y-0.5 hover:border-brand hover:shadow-xs"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <strong className="text-sm font-semibold text-ink">{item.title}</strong>
                  <Badge variant="brand">
                    <span className="font-mono tabular-nums">{Math.round(item.score)}%</span> match
                  </Badge>
                </div>
                <RecommendationEvidence item={item} />
              </Link>
            ))}
            {!recs.length && (
              <div className="rounded-[var(--radius-md)] border border-border-subtle bg-surface-subtle/80 p-4">
                <p className="text-sm text-ink-muted">
                  Set your interests in your profile to tune your recommendations.
                </p>
                <Link
                  to="/profile"
                  className="mt-2 inline-block text-xs font-semibold text-brand hover:underline"
                >
                  Open profile preferences →
                </Link>
              </div>
            )}
          </div>
        </Card>
      </div>

      <Card className="mt-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-ink">Completed skills</h2>
          {data.completedSkills.length > 0 && (
            <span className="font-mono text-xs text-ink-subtle tabular-nums">
              {data.completedSkills.length} earned
            </span>
          )}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {data.completedSkills.map((name) => (
            <Badge key={name} variant="ok">
              ✓ {name}
            </Badge>
          ))}
          {!data.completedSkills.length && (
            <span className="text-sm text-ink-muted">Your skill milestones will appear here.</span>
          )}
        </div>
      </Card>
    </div>
  );
}
