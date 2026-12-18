import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../api/client.js';
import { Badge } from '../components/ui/Badge.jsx';
import { Card } from '../components/ui/Card.jsx';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { ErrorState, LoadingState, MutationError } from '../components/ui/States.jsx';

function statusBadgeVariant(status) {
  if (status === 'COMPLETED') return 'ok';
  if (status === 'IN_PROGRESS') return 'info';
  return 'neutral';
}

export function RoadmapPage() {
  const { id } = useParams();
  const qc = useQueryClient();
  const { data, error, isLoading, refetch } = useQuery({
    queryKey: ['roadmap', id],
    queryFn: () => apiClient.get(`/learning/roadmaps/${id}`),
  });
  const update = useMutation({
    mutationFn: ({ topicId, status }) =>
      apiClient.patch(`/learning/progress/${topicId}`, { status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['roadmap', id] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  if (isLoading) return <LoadingState label="Loading your roadmap…" />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  const { roadmap, resources } = data;
  const snapshot = roadmap.planSnapshot;

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow="Your learning sequence"
        title={roadmap.title}
        text={roadmap.track.description}
      />

      <MutationError mutation={update} />

      {snapshot && (
        <Card variant="glass" className="relative mb-8 overflow-hidden">
          <div
            aria-hidden="true"
            className="bg-fine-grid grid-fade-mask pointer-events-none absolute inset-0 opacity-65"
          />
          <div className="relative">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-base font-bold text-ink">Your plan at this pace</h2>
              <Badge variant="brand">
                ~{snapshot.track.estimatedWeeksAtCurrentPace} weeks ·{' '}
                {snapshot.track.estimatedHours} hours
              </Badge>
            </div>
            {snapshot.track.learningObjectives?.length > 0 && (
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-ink-muted">
                {snapshot.track.learningObjectives.slice(0, 5).map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
            {snapshot.prerequisiteGaps?.length > 0 && (
              <p className="mt-4 rounded-[var(--radius-md)] border border-status-warn-border bg-status-warn-bg px-3.5 py-2.5 text-sm text-status-warn">
                Prerequisite areas to review: {snapshot.prerequisiteGaps.join(', ')}
              </p>
            )}
          </div>
        </Card>
      )}

      <div className="space-y-8 border-l-2 border-brand-border pl-6">
        {roadmap.track.stages.map((stage) => {
          const totalTopics = stage.topics.length;
          const completedTopics = stage.topics.filter(
            (t) => t.progress[0]?.status === 'COMPLETED',
          ).length;
          const stagePercent = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

          return (
            <section key={stage.id} className="relative">
              <span
                aria-hidden="true"
                className="absolute -left-[35px] top-1 flex h-6 w-6 items-center justify-center rounded-full border border-brand bg-surface-elevated font-mono text-[11px] font-bold text-brand shadow-2xs"
              >
                {stage.order}
              </span>
              <Card>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="font-mono text-xs font-semibold tracking-wider text-brand uppercase">
                    Stage {stage.order} · {stage.estimatedHours} hours
                  </p>
                  <div className="flex items-center gap-2.5">
                    <div className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-surface-subtle sm:block">
                      <div
                        className="h-full rounded-full bg-brand transition-all duration-300"
                        style={{ width: `${stagePercent}%` }}
                      />
                    </div>
                    <span className="font-mono text-xs text-ink-subtle tabular-nums">
                      {completedTopics}/{totalTopics} completed
                    </span>
                  </div>
                </div>

                <h2 className="mt-1.5 text-xl font-bold text-ink">{stage.title}</h2>
                <p className="mt-1.5 text-sm text-ink-muted">{stage.description}</p>

                {stage.learningObjectives?.length > 0 && (
                  <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-ink-muted">
                    {stage.learningObjectives.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )}

                {stage.projectBrief && (
                  <p className="mt-4 rounded-[var(--radius-md)] border border-brand-border bg-brand-soft p-3.5 text-sm text-ink">
                    <strong>Stage project:</strong> {stage.projectBrief}
                  </p>
                )}

                <div className="mt-5 space-y-2.5">
                  {stage.topics.map((topic) => {
                    const status = topic.progress[0]?.status || 'NOT_STARTED';
                    return (
                      <div
                        key={topic.id}
                        className="flex flex-col justify-between gap-3 rounded-[var(--radius-md)] border border-border-subtle bg-surface p-4 transition-colors hover:border-border-strong sm:flex-row sm:items-center"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-ink">{topic.title}</p>
                            <Badge variant={statusBadgeVariant(status)}>
                              {status.toLowerCase().replaceAll('_', ' ')}
                            </Badge>
                          </div>
                          <p className="mt-1 text-sm text-ink-muted">
                            {topic.skill.name} · {topic.description}
                          </p>
                          {topic.completionCriteria && (
                            <p className="mt-1 font-mono text-[11px] text-ink-subtle">
                              Completion evidence: {topic.completionCriteria}
                            </p>
                          )}
                          {topic.skill.prerequisites?.length > 0 && (
                            <p className="mt-1 text-xs text-ink-subtle">
                              Prerequisites:{' '}
                              {topic.skill.prerequisites
                                .map((x) => x.prerequisite.name)
                                .join(', ')}
                            </p>
                          )}
                        </div>

                        <select
                          aria-label={`Progress for ${topic.title}`}
                          value={status}
                          onChange={(e) =>
                            update.mutate({ topicId: topic.id, status: e.target.value })
                          }
                          className="shrink-0 rounded-[var(--radius-md)] border border-border-strong bg-surface-elevated px-3 py-2 text-sm text-ink shadow-2xs transition-colors hover:border-ink-subtle focus:border-brand focus:ring-2 focus:ring-brand/15 focus:outline-none"
                        >
                          <option value="NOT_STARTED">Not started</option>
                          <option value="IN_PROGRESS">In progress</option>
                          <option value="COMPLETED">Completed</option>
                        </select>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </section>
          );
        })}
      </div>

      <Card className="mt-8">
        <h2 className="text-base font-bold text-ink">Resources for this roadmap</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {resources.map((r) => (
            <a
              key={r.id}
              href={r.url}
              target="_blank"
              rel="noreferrer"
              className="rounded-[var(--radius-md)] border border-border-subtle bg-surface p-3.5 transition-all duration-150 hover:border-brand hover:bg-brand-soft/60"
            >
              <strong className="text-sm font-semibold text-ink">{r.name}</strong>
              <p className="mt-1 font-mono text-[11px] text-ink-muted">
                {r.pricing?.toLowerCase()} · {r.type.toLowerCase()} ·{' '}
                {r.resourceSkills.map(({ skill }) => skill.name).join(' · ')}
              </p>
            </a>
          ))}
        </div>
        {!resources.length && (
          <p className="mt-3 text-sm text-ink-muted">
            There are no verified resources linked to this path yet.
          </p>
        )}
      </Card>
    </div>
  );
}
