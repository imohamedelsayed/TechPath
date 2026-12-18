import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../api/client.js';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  filterFieldClass,
} from '../components/ui/States.jsx';

const RESOURCE_TYPES = [
  'BOOK',
  'VIDEO',
  'COURSE',
  'DOCUMENTATION',
  'INTERACTIVE',
  'PRACTICE',
  'PROJECT',
  'ARTICLE',
  'CERTIFICATION',
];

function pricingVariant(pricing) {
  if (pricing === 'FREE') return 'ok';
  if (pricing === 'FREEMIUM') return 'warn';
  return 'info';
}

export function ResourcesPage() {
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [language, setLanguage] = useState('');
  const [pricing, setPricing] = useState('');
  const [provider, setProvider] = useState('');
  const [family, setFamily] = useState('');
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState('name');
  const [viewMode, setViewMode] = useState('grid');
  const [selectedResource, setSelectedResource] = useState(null);

  const query = { q, type, difficulty, language, pricing, provider, family, sort: sortBy, page, pageSize: 12 };
  const resources = useQuery({
    queryKey: ['resources', query],
    queryFn: () => apiClient.get('/resources', { query }),
    placeholderData: (previous) => previous,
  });
  const tracks = useQuery({
    queryKey: ['tracks', undefined],
    queryFn: () => apiClient.get('/tracks'),
  });

  const families = [
    ...new Map(
      (tracks.data?.tracks || [])
        .filter((t) => t.family)
        .map((t) => [t.family.slug, t.family.title]),
    ).entries(),
  ];

  const resetPage = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  const clearAll = () => {
    setQ('');
    setType('');
    setDifficulty('');
    setLanguage('');
    setPricing('');
    setProvider('');
    setFamily('');
    setPage(1);
  };

  const retry = () => Promise.all([resources.refetch(), tracks.refetch()]);
  const error = resources.error || tracks.error;

  // Ordering is applied by the API before pagination so sorting spans the whole catalog,
  // not only the 12 rows already fetched for the current page.
  const items = resources.data?.resources || [];

  return (
    <div className="animate-fade-up">
      <PageHeader
        grid
        eyebrow="Curated learning library"
        title="Find your next resource"
        text="Search across free, freemium, and paid material. Filter by format, level, language, provider, and learning area."
      />

      <div className="mb-4 flex flex-wrap items-center gap-1.5" role="group" aria-label="Quick format filter">
        <button
          type="button"
          onClick={() => resetPage(setType)('')}
          className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-all duration-150 ${
            type === ''
              ? 'border-brand bg-brand text-brand-ink shadow-2xs'
              : 'border-border-subtle bg-surface-elevated text-ink-muted hover:border-border-strong hover:text-ink'
          }`}
        >
          All formats
        </button>
        {RESOURCE_TYPES.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => resetPage(setType)(type === item ? '' : item)}
            className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-all duration-150 ${
              type === item
                ? 'border-brand bg-brand text-brand-ink shadow-2xs'
                : 'border-border-subtle bg-surface-elevated text-ink-muted hover:border-border-strong hover:text-ink'
            }`}
          >
            {item.toLowerCase()}
          </button>
        ))}
      </div>

      <div className="mb-6 rounded-[var(--radius-lg)] border border-border-subtle bg-surface-elevated/80 p-3 shadow-2xs">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            aria-label="Search resources"
            value={q}
            onChange={(e) => resetPage(setQ)(e.target.value)}
            placeholder="Search title, provider, or skill"
            className={filterFieldClass}
          />
          <select
            aria-label="Filter by resource type"
            value={type}
            onChange={(e) => resetPage(setType)(e.target.value)}
            className={filterFieldClass}
          >
            <option value="">All formats</option>
            {RESOURCE_TYPES.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <select
            aria-label="Filter by difficulty"
            value={difficulty}
            onChange={(e) => resetPage(setDifficulty)(e.target.value)}
            className={filterFieldClass}
          >
            <option value="">All levels</option>
            {['BEGINNER', 'INTERMEDIATE', 'ADVANCED'].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <select
            aria-label="Filter by language"
            value={language}
            onChange={(e) => resetPage(setLanguage)(e.target.value)}
            className={filterFieldClass}
          >
            <option value="">All languages</option>
            <option>English</option>
            <option>Arabic</option>
          </select>
          <select
            aria-label="Filter by pricing"
            value={pricing}
            onChange={(e) => resetPage(setPricing)(e.target.value)}
            className={filterFieldClass}
          >
            <option value="">All pricing</option>
            {['FREE', 'FREEMIUM', 'PAID'].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <input
            aria-label="Filter by provider"
            value={provider}
            onChange={(e) => resetPage(setProvider)(e.target.value)}
            placeholder="Provider"
            className={filterFieldClass}
          />
          <select
            aria-label="Filter by learning area"
            value={family}
            onChange={(e) => resetPage(setFamily)(e.target.value)}
            className={filterFieldClass}
          >
            <option value="">All learning areas</option>
            {families.map(([slug, title]) => (
              <option key={slug} value={slug}>
                {title}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <select
              aria-label="Sort resources"
              value={sortBy}
              onChange={(e) => resetPage(setSortBy)(e.target.value)}
              className={filterFieldClass}
            >
              <option value="name">Sort: Title (A–Z)</option>
              <option value="difficulty">Sort: Difficulty</option>
              <option value="type">Sort: Format</option>
              <option value="pricing">Sort: Pricing</option>
              <option value="provider">Sort: Provider</option>
            </select>
            <button
              type="button"
              onClick={() => setViewMode((m) => (m === 'grid' ? 'table' : 'grid'))}
              className="shrink-0 cursor-pointer rounded-[var(--radius-md)] border border-border-strong bg-surface-elevated px-3.5 py-2 font-mono text-xs font-medium text-ink-muted transition-colors hover:border-ink-subtle hover:text-ink"
              aria-label="Toggle list or table view"
            >
              {viewMode === 'grid' ? 'Table' : 'Cards'}
            </button>
          </div>
        </div>
      </div>

      {resources.isPending || tracks.isPending ? (
        <LoadingState label="Loading curated resources…" />
      ) : error ? (
        <ErrorState error={error} onRetry={retry} />
      ) : !items.length ? (
        <EmptyState
          title="No resources match your filters"
          action={
            <Button variant="secondary" size="sm" onClick={clearAll}>
              Clear all filters
            </Button>
          }
        >
          No resources match all of those filters. Clear a filter or try a broader search.
        </EmptyState>
      ) : (
        <>
          {viewMode === 'table' ? (
            <div className="overflow-x-auto rounded-[var(--radius-lg)] border border-border-subtle bg-surface-elevated shadow-[var(--shadow-card)]">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border-subtle bg-surface-subtle/80 text-xs font-semibold text-ink-muted uppercase">
                    <th className="px-4 py-3">Resource</th>
                    <th className="px-4 py-3">Format</th>
                    <th className="px-4 py-3">Level</th>
                    <th className="px-4 py-3">Pricing</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {items.map((r) => (
                    <tr key={r.id} className="transition-colors hover:bg-surface-subtle/50">
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-ink">{r.name}</p>
                        <p className="text-xs text-ink-subtle">
                          {r.provider} ·{' '}
                          {(r.languages?.length ? r.languages : [r.language]).join(', ')}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-ink-muted">
                        {r.type.toLowerCase().replaceAll('_', ' ')}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-ink-muted">
                        {r.difficulty.toLowerCase()}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant={pricingVariant(r.pricing)}>
                          {r.pricing.toLowerCase()}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setSelectedResource(r)}
                            className="cursor-pointer text-xs font-semibold text-brand hover:underline"
                          >
                            Details
                          </button>
                          <a
                            href={r.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs font-semibold text-ink-muted hover:text-ink"
                          >
                            Open ↗
                          </a>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2">
              {items.map((r) => (
                <Card key={r.id} interactive as="article" className="flex flex-col">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant={pricingVariant(r.pricing)}>
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 rounded-full bg-current"
                        />
                        {r.pricing.toLowerCase()}
                      </Badge>
                      <Badge variant="neutral">
                        {r.type.toLowerCase().replaceAll('_', ' ')}
                      </Badge>
                    </div>
                    <span className="font-mono text-xs text-ink-subtle">
                      {r.difficulty.toLowerCase()}
                    </span>
                  </div>

                  <h2 className="mt-3.5 text-lg font-bold text-ink">{r.name}</h2>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-muted">
                    {r.description}
                  </p>
                  <p className="mt-3 font-mono text-xs text-ink-subtle">
                    {r.provider || 'Verified source'} ·{' '}
                    {(r.languages?.length ? r.languages : [r.language]).join(', ')}
                  </p>

                  {(r.families?.length > 0 || r.resourceSkills?.length > 0) && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {r.families?.map(({ family: item }) => (
                        <Badge key={item.slug} variant="brand">
                          {item.title}
                        </Badge>
                      ))}
                      {r.resourceSkills?.slice(0, 4).map(({ skill }) => (
                        <Badge key={skill.id} variant="neutral">
                          {skill.name}
                        </Badge>
                      ))}
                    </div>
                  )}

                  <div className="mt-4 flex items-center justify-between border-t border-border-subtle pt-3.5">
                    <a
                      className="text-sm font-semibold text-brand hover:underline"
                      href={r.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open provider page ↗
                    </a>
                    <button
                      type="button"
                      onClick={() => setSelectedResource(r)}
                      className="cursor-pointer rounded-full border border-transparent px-3 py-1 text-xs font-medium text-ink-muted transition-colors hover:border-border-subtle hover:bg-surface-subtle hover:text-ink"
                    >
                      Inspect details
                    </button>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {resources.data?.pagination && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
              <p className="font-mono text-xs text-ink-muted tabular-nums">
                Page {resources.data.pagination.page} of{' '}
                {Math.max(1, resources.data.pagination.pages)} · {resources.data.pagination.total}{' '}
                resources
              </p>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page >= resources.data.pagination.pages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <Modal
        open={Boolean(selectedResource)}
        onClose={() => setSelectedResource(null)}
        eyebrow={
          selectedResource
            ? `${selectedResource.type.toLowerCase().replaceAll('_', ' ')} · ${selectedResource.difficulty.toLowerCase()}`
            : ''
        }
        title={selectedResource?.name || ''}
      >
        {selectedResource && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={pricingVariant(selectedResource.pricing)}>
                {selectedResource.pricing.toLowerCase()}
              </Badge>
              {selectedResource.provider && (
                <Badge variant="neutral">Provider: {selectedResource.provider}</Badge>
              )}
              {selectedResource.author && (
                <Badge variant="neutral">Author: {selectedResource.author}</Badge>
              )}
            </div>

            <p className="text-sm leading-relaxed text-ink-muted">{selectedResource.description}</p>

            <dl className="grid gap-3 rounded-[var(--radius-md)] border border-border-subtle bg-surface-subtle p-4 text-xs sm:grid-cols-2">
              <div>
                <dt className="font-semibold text-ink">Languages</dt>
                <dd className="mt-1 text-ink-muted">
                  {(selectedResource.languages?.length
                    ? selectedResource.languages
                    : [selectedResource.language]
                  ).join(', ')}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-ink">Mapped skills</dt>
                <dd className="mt-1 text-ink-muted">
                  {selectedResource.resourceSkills?.length
                    ? selectedResource.resourceSkills.map(({ skill }) => skill.name).join(', ')
                    : 'General reference'}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
              {selectedResource.verificationEvidenceUrl ? (
                <a
                  href={selectedResource.verificationEvidenceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-medium text-ink-muted hover:text-ink hover:underline"
                >
                  View access verification record ↗
                </a>
              ) : (
                <span className="text-xs text-ink-subtle">Verified catalog entry</span>
              )}
              <a
                href={selectedResource.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center rounded-[var(--radius-md)] bg-brand px-4 py-2 text-sm font-semibold text-brand-ink shadow-xs transition-colors hover:bg-brand-hover"
              >
                Open provider page ↗
              </a>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
