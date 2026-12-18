import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../api/client.js';
import { Card } from '../components/ui/Card.jsx';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { ErrorState, LoadingState, MutationError } from '../components/ui/States.jsx';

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
  if (kind === 'completed') {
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
      <circle cx="10" cy="10" r="6.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M10 6.8v3.4l2.2 1.3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function ProgressPage() {
  const qc = useQueryClient();
  const { data, error, isLoading, refetch } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => apiClient.get('/learning/dashboard'),
  });
  const [ratings, setRatings] = useState({});
  const save = useMutation({
    mutationFn: ({ skillId, level }) => apiClient.put(`/learning/skills/${skillId}`, { level }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['recommendations'] });
    },
  });

  if (isLoading) return <LoadingState label="Loading your progress…" />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  const { statistics, roadmaps, selfReportedSkills, history } = data;

  return (
    <div className="animate-fade-up">
      <PageHeader
        grid
        eyebrow="Your progress"
        title="Small steps add up"
        text="Mark skills with your own confidence rating and review the learning milestones you’ve reached."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-ink-muted">Overall progress</p>
            <span className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] border border-brand-border bg-brand-soft text-brand">
              <StatIcon kind="progress" />
            </span>
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-ink tabular-nums">
            {statistics.progressPercent}%
          </p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-subtle">
            <div
              className="h-full rounded-full bg-brand transition-all duration-300"
              style={{ width: `${statistics.progressPercent}%` }}
            />
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-ink-muted">Completed topics</p>
            <span className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] border border-status-ok-border bg-status-ok-bg text-status-ok">
              <StatIcon kind="completed" />
            </span>
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-ink tabular-nums">
            {statistics.completedTopics}
          </p>
          <p className="mt-3 text-xs text-ink-subtle">Verified inside your roadmap stages</p>
        </Card>
        <Card>
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-ink-muted">In progress</p>
            <span className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] border border-status-info-border bg-status-info-bg text-status-info">
              <StatIcon kind="active" />
            </span>
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-ink tabular-nums">
            {statistics.activeTopics}
          </p>
          <p className="mt-3 text-xs text-ink-subtle">Topics currently underway</p>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="text-lg font-bold text-ink">Self-reported skills</h2>
          <p className="mt-1 text-sm text-ink-muted">
            These are your own confidence ratings, not externally verified credentials.
          </p>
          <MutationError mutation={save} />
          <div className="mt-5 space-y-5">
            {selfReportedSkills.map((item) => {
              const currentLevel = ratings[item.skillId] ?? item.level;
              return (
                <label key={item.skillId} className="block rounded-[var(--radius-md)] border border-border-subtle bg-surface p-3.5 text-sm">
                  <span className="flex justify-between">
                    <span className="font-medium text-ink">{item.name}</span>
                    <span className="font-mono text-xs font-semibold text-brand tabular-nums">
                      {currentLevel}%
                    </span>
                  </span>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={currentLevel}
                    onChange={(e) =>
                      setRatings({ ...ratings, [item.skillId]: Number(e.target.value) })
                    }
                    onMouseUp={(e) =>
                      save.mutate({ skillId: item.skillId, level: Number(e.currentTarget.value) })
                    }
                    onTouchEnd={(e) =>
                      save.mutate({ skillId: item.skillId, level: Number(e.currentTarget.value) })
                    }
                    onKeyUp={(e) => {
                      if (
                        [
                          'ArrowLeft',
                          'ArrowRight',
                          'ArrowUp',
                          'ArrowDown',
                          'Home',
                          'End',
                          'PageUp',
                          'PageDown',
                        ].includes(e.key)
                      ) {
                        save.mutate({ skillId: item.skillId, level: Number(e.currentTarget.value) });
                      }
                    }}
                    className="mt-2.5 w-full accent-[var(--brand-primary)]"
                  />
                </label>
              );
            })}
            {!selfReportedSkills.length && (
              <p className="rounded-[var(--radius-md)] border border-border-subtle bg-surface-subtle p-4 text-sm text-ink-muted">
                Create a roadmap and rate your confidence as you learn.
              </p>
            )}
          </div>
        </Card>

        <Card>
          <h2 className="text-lg font-bold text-ink">Learning history</h2>
          <div className="mt-4 space-y-3">
            {history.map((event) => (
              <div key={event.id} className="border-l-2 border-brand-border pl-4">
                <p className="text-sm font-medium text-ink">
                  {event.toStatus.replaceAll('_', ' ').toLowerCase()} ·{' '}
                  {event.topic?.title || event.skill?.name || 'Learning activity'}
                </p>
                <p className="mt-1 font-mono text-xs text-ink-subtle">
                  {new Date(event.happenedAt).toLocaleDateString()}
                </p>
              </div>
            ))}
            {!history.length && (
              <p className="text-sm text-ink-muted">Changes to topic status will appear here.</p>
            )}
          </div>
        </Card>
      </div>

      <Card className="mt-6">
        <h2 className="text-base font-bold text-ink">Active learning paths</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {roadmaps.map((r) => (
            <Link
              key={r.id}
              to={`/roadmaps/${r.id}`}
              className="rounded-[var(--radius-md)] border border-border-subtle bg-surface p-4 transition-all duration-150 hover:-translate-y-0.5 hover:border-brand hover:bg-brand-soft/60 hover:shadow-xs"
            >
              <p className="font-semibold text-ink">{r.track.title}</p>
              <p className="mt-1 font-mono text-xs text-ink-muted">
                Updated {new Date(r.updatedAt).toLocaleDateString()}
              </p>
            </Link>
          ))}
        </div>
        {!roadmaps.length && (
          <Link to="/tracks" className="mt-3 inline-block text-sm font-semibold text-brand hover:underline">
            Browse tracks →
          </Link>
        )}
      </Card>
    </div>
  );
}
