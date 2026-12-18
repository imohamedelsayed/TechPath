import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../api/client.js';
import { useAuthToken } from '../api/session.js';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  MutationError,
  filterFieldClass,
} from '../components/ui/States.jsx';

const DIFFICULTY_ORDER = { BEGINNER: 1, INTERMEDIATE: 2, ADVANCED: 3 };

function difficultyVariant(level) {
  if (level === 'BEGINNER') return 'ok';
  if (level === 'INTERMEDIATE') return 'info';
  return 'warn';
}

export function TracksPage() {
  const [q, setQ] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [category, setCategory] = useState('');

  const { data, error, isLoading, refetch } = useQuery({
    queryKey: ['tracks', { q, difficulty, category }],
    queryFn: () => apiClient.get('/tracks', { query: { q, difficulty, category } }),
  });
  const allTracksQuery = useQuery({
    queryKey: ['tracks', undefined],
    queryFn: () => apiClient.get('/tracks'),
  });

  const tracks = data?.tracks || [];
  const groups = [
    ...new Map(
      tracks.map((track) => [track.familyId || track.slug, track.family?.title || track.title]),
    ).keys(),
  ].map((id) => ({
    id,
    tracks: tracks
      .filter((track) => (track.familyId || track.slug) === id)
      .sort((a, b) => (DIFFICULTY_ORDER[a.difficulty] || 9) - (DIFFICULTY_ORDER[b.difficulty] || 9)),
  }));
  const categorySource = allTracksQuery.data?.tracks || tracks;
  const categories = [...new Set(categorySource.map((track) => track.category))].sort();

  return (
    <div className="animate-fade-up">
      <PageHeader
        grid
        eyebrow="Find your direction"
        title="Technology tracks"
        text="Explore 21 learning areas with distinct beginner, intermediate, and advanced sequences. Take a short assessment for a more precise starting point."
        action={
          <Link
            to="/assessment"
            className="inline-flex items-center justify-center rounded-[var(--radius-md)] bg-brand px-4 py-2.5 text-sm font-semibold text-brand-ink shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:bg-brand-hover hover:shadow-sm"
          >
            Take assessment
          </Link>
        }
      />

      <div className="mb-6 rounded-[var(--radius-lg)] border border-border-subtle bg-surface-elevated/80 p-3 shadow-2xs">
        <div className="grid gap-3 sm:grid-cols-[1fr_220px_190px]">
          <input
            aria-label="Search tracks"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search development, data, security…"
            className={filterFieldClass}
          />
          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className={filterFieldClass}
          >
            <option value="">All categories</option>
            {categories.map((cat) => (
              <option key={cat}>{cat}</option>
            ))}
          </select>
          <select
            aria-label="Filter by difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className={filterFieldClass}
          >
            <option value="">All levels</option>
            {['BEGINNER', 'INTERMEDIATE', 'ADVANCED'].map((lvl) => (
              <option key={lvl}>{lvl}</option>
            ))}
          </select>
        </div>
      </div>

      {isLoading ? (
        <LoadingState label="Loading technology tracks…" />
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !groups.length ? (
        <EmptyState title="No matching tracks">
          No tracks match those filters. Try a different search or clear a filter.
        </EmptyState>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {groups.map(({ id, tracks: variants }) => {
            const lead = variants[0];
            return (
              <Card key={id} interactive as="article" className="flex flex-col">
                <div className="flex items-center justify-between gap-3">
                  <Badge variant="brand">{lead.category}</Badge>
                  <span className="font-mono text-xs text-ink-subtle tabular-nums">
                    {variants.length} level{variants.length === 1 ? '' : 's'}
                  </span>
                </div>

                <h2 className="mt-4 text-xl font-bold text-ink">
                  {lead.family?.title || lead.title}
                </h2>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-muted">
                  {lead.family?.description || lead.description}
                </p>

                {lead.skills?.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {lead.skills.slice(0, 4).map(({ skill }) => (
                      <Badge key={skill.id} variant="neutral">
                        {skill.name}
                      </Badge>
                    ))}
                  </div>
                )}

                <div className="mt-5 flex flex-wrap gap-2 border-t border-border-subtle pt-4">
                  {variants.map((level) => (
                    <Link
                      key={level.id}
                      to={`/tracks/${level.slug}`}
                      className="inline-flex items-center gap-2 rounded-[var(--radius-sm)] border border-border-strong bg-surface px-3 py-1.5 text-xs font-semibold text-ink transition-all duration-150 hover:border-brand hover:bg-brand-soft hover:text-brand"
                    >
                      <Badge variant={difficultyVariant(level.difficulty)}>
                        {level.difficulty.toLowerCase()}
                      </Badge>
                      <span className="font-mono text-ink-subtle tabular-nums">
                        {level.estimatedWeeks}w
                      </span>
                    </Link>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function TrackDetailPage() {
  const { slug } = useParams();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const token = useAuthToken();
  const { data, error, isLoading, refetch } = useQuery({
    queryKey: ['track', slug],
    queryFn: () => apiClient.get(`/tracks/${slug}`),
  });
  const create = useMutation({
    mutationFn: (trackId) => apiClient.post('/learning/roadmaps', { trackId }),
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['recommendations'] });
      if (result?.roadmap?.id) navigate(`/roadmaps/${result.roadmap.id}`);
    },
  });

  if (isLoading) return <LoadingState label="Loading track syllabus…" />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  const { track, resources } = data;

  return (
    <div className="animate-fade-up">
      <PageHeader
        grid
        eyebrow={`${track.category} · ${track.difficulty.toLowerCase()} · ${track.estimatedWeeks} weeks`}
        title={track.title}
        text={track.description}
        action={
          <Button
            onClick={() => {
              if (!token) {
                navigate('/login');
                return;
              }
              create.mutate(track.id);
            }}
            disabled={create.isPending}
          >
            {create.isPending ? 'Creating…' : 'Add my roadmap'}
          </Button>
        }
      />

      <MutationError mutation={create} />
      {create.isError && create.error?.status === 403 && (
        <p className="mt-0 mb-4 text-sm text-ink-muted">
          Placement checks keep advanced paths honest.{' '}
          <Link to="/assessment" className="font-semibold text-brand hover:underline">
            Take or update your assessment →
          </Link>
        </p>
      )}

      <div className="mb-6 grid gap-5 lg:grid-cols-2">
        <Card>
          <h2 className="text-base font-semibold text-ink">Learning objectives</h2>
          {track.learningObjectives?.length ? (
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-ink-muted">
              {track.learningObjectives.map((item, idx) => (
                <li key={`${idx}-${item}`}>{item}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-ink-muted">
              No specific learning objectives have been added for this track yet.
            </p>
          )}
        </Card>
        <Card>
          <h2 className="text-base font-semibold text-ink">Expected outcomes</h2>
          {track.expectedOutcomes?.length ? (
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-ink-muted">
              {track.expectedOutcomes.map((item, idx) => (
                <li key={`${idx}-${item}`}>{item}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-ink-muted">
              Complete the stages below to build practical skills in this track.
            </p>
          )}
          {track.family?.prerequisites?.length > 0 && (
            <p className="mt-4 rounded-[var(--radius-md)] border border-status-warn-border bg-status-warn-bg px-3.5 py-2.5 text-sm text-status-warn">
              Prerequisite areas:{' '}
              {track.family.prerequisites.map((item) => item.prerequisite.title).join(', ')}
            </p>
          )}
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card>
          <h2 className="text-lg font-bold text-ink">Learning sequence</h2>
          <ol className="mt-6 space-y-7 border-l-2 border-brand-border pl-6">
            {track.stages?.map((stage) => (
              <li key={stage.id} className="relative">
                <span
                  aria-hidden="true"
                  className="absolute -left-[33px] top-0.5 flex h-5 w-5 items-center justify-center rounded-full border border-brand bg-surface-elevated font-mono text-[10px] font-bold text-brand shadow-2xs"
                >
                  {stage.order}
                </span>
                <p className="font-mono text-xs font-semibold tracking-wider text-brand uppercase">
                  Stage {stage.order} · {stage.estimatedHours} hours
                </p>
                <h3 className="mt-1 text-base font-semibold text-ink">{stage.title}</h3>
                <p className="mt-1 text-sm text-ink-muted">{stage.description}</p>

                {stage.learningObjectives?.length > 0 && (
                  <ul className="mt-2.5 list-disc space-y-1 pl-5 text-xs text-ink-muted">
                    {stage.learningObjectives.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )}

                {stage.projectBrief && (
                  <p className="mt-3 rounded-[var(--radius-md)] border border-brand-border bg-brand-soft p-3 text-sm text-ink">
                    <strong>Project:</strong> {stage.projectBrief}
                  </p>
                )}

                <ul className="mt-3 space-y-2">
                  {stage.topics?.map((topic) => (
                    <li
                      key={topic.id}
                      className="rounded-[var(--radius-md)] border border-border-subtle bg-surface p-3.5 transition-colors hover:border-border-strong"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <strong className="text-sm font-semibold text-ink">{topic.title}</strong>
                        <Badge variant="neutral">{topic.skill.name}</Badge>
                      </div>
                      <p className="mt-1 text-xs text-ink-muted">{topic.description}</p>
                      {topic.completionCriteria && (
                        <p className="mt-1.5 font-mono text-[11px] text-ink-subtle">
                          Completion evidence: {topic.completionCriteria}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </Card>

        <aside className="space-y-5">
          <Card>
            <h2 className="text-base font-semibold text-ink">Skills you’ll build</h2>
            <div className="mt-4 divide-y divide-border-subtle">
              {track.skills?.map(({ skill }) => (
                <div key={skill.id} className="py-3 first:pt-0 last:pb-0">
                  <p className="text-sm font-medium text-ink">{skill.name}</p>
                  <p className="mt-0.5 text-xs text-ink-muted">{skill.description}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <h2 className="text-base font-semibold text-ink">Related resources</h2>
            <div className="mt-4 space-y-2.5">
              {resources.map((r) => (
                <a
                  key={r.id}
                  href={r.url}
                  target="_blank"
                  rel="noreferrer"
                  className="block rounded-[var(--radius-md)] border border-border-subtle bg-surface p-3 transition-all duration-150 hover:border-brand hover:bg-brand-soft/60"
                >
                  <strong className="text-sm font-semibold text-ink">{r.name}</strong>
                  <p className="mt-1 font-mono text-[11px] text-ink-subtle">
                    {r.pricing?.toLowerCase()} · {r.type.toLowerCase()} · {r.provider}
                  </p>
                </a>
              ))}
            </div>
            {!resources.length && (
              <p className="mt-3 text-sm text-ink-muted">
                No reviewed resources are linked to this track yet.
              </p>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}
