import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../api/client.js';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { MultiSelect } from '../components/ui/MultiSelect.jsx';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import {
  ErrorState,
  LoadingState,
  filterFieldClass,
  inputFieldClass,
} from '../components/ui/States.jsx';
import { Tabs } from '../components/ui/Tabs.jsx';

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

const LANGUAGE_OPTIONS = [
  { value: 'English', label: 'English' },
  { value: 'Arabic', label: 'Arabic' },
];

export function AdminPage() {
  const qc = useQueryClient();
  const [resourcePage, setResourcePage] = useState(1);
  const [resourceSearch, setResourceSearch] = useState('');
  const resourceQuery = {
    includeUnverified: 'true',
    ...(resourcePage > 1 || resourceSearch.trim()
      ? {
          page: resourcePage,
          pageSize: 12,
          ...(resourceSearch.trim() ? { q: resourceSearch.trim() } : {}),
        }
      : {}),
  };
  const me = useQuery({ queryKey: ['me'], queryFn: () => apiClient.get('/auth/me') });
  const tracks = useQuery({
    queryKey: ['tracks', 'admin'],
    queryFn: () => apiClient.get('/tracks', { query: { includeInactive: 'true' } }),
  });
  const skills = useQuery({
    queryKey: ['skills', undefined],
    queryFn: () => apiClient.get('/tracks/skills'),
  });
  const resources = useQuery({
    queryKey: ['resources', 'admin', resourceQuery],
    queryFn: () => apiClient.get('/resources', { query: resourceQuery }),
    placeholderData: (previous) => previous,
  });

  const emptyTrackForm = {
    slug: '',
    title: '',
    category: 'Development',
    description: '',
    difficulty: 'BEGINNER',
    estimatedWeeks: 12,
    familyId: '',
    active: true,
  };

  const [activeTab, setActiveTab] = useState('tracks');
  const [trackSearch, setTrackSearch] = useState('');
  const [track, setTrack] = useState('');
  const [notice, setNotice] = useState('');
  const [editingTrackId, setEditingTrackId] = useState(null);
  const [editingResourceId, setEditingResourceId] = useState(null);
  const [form, setForm] = useState(emptyTrackForm);
  const [skill, setSkill] = useState({ slug: '', name: '', description: '' });
  const [skillToLink, setSkillToLink] = useState('');
  const [stage, setStage] = useState({
    title: '',
    description: '',
    order: 1,
    estimatedHours: 12,
    skillIds: [],
  });
  const [stageValidationError, setStageValidationError] = useState('');
  const [resourceValidationError, setResourceValidationError] = useState('');

  const emptyResource = {
    name: '',
    description: '',
    url: '',
    verificationEvidenceUrl: '',
    type: 'DOCUMENTATION',
    difficulty: 'BEGINNER',
    provider: '',
    pricing: 'FREE',
    language: 'English',
    languages: ['English'],
    familyIds: [],
    skillIds: [],
  };
  const [resource, setResource] = useState(emptyResource);

  const trackItems = tracks.data?.tracks || [];
  const normalizedTrackSearch = trackSearch.trim().toLowerCase();
  const filteredTrackItems = normalizedTrackSearch
    ? trackItems.filter((item) =>
        [item.title, item.slug, item.category, item.difficulty]
          .filter(Boolean)
          .some((field) => field.toLowerCase().includes(normalizedTrackSearch)),
      )
    : trackItems;
  const editingTrack = editingTrackId
    ? trackItems.find((item) => item.id === editingTrackId) || null
    : null;
  const selectedTrackForSkills = track
    ? trackItems.find((item) => item.id === track) || null
    : null;
  const skillItems = skills.data?.skills || [];
  const resourceItems = resources.data?.resources || [];
  const resourceTotal = resources.data?.pagination?.total ?? resourceItems.length;
  const resourcePages = Math.max(1, resources.data?.pagination?.pages ?? 1);
  const familyItems = [
    ...new Map(
      trackItems.filter((item) => item.family).map((item) => [item.familyId, item.family]),
    ).entries(),
  ];
  const skillOptions = skillItems.map((item) => ({
    value: item.id,
    label: item.name,
    keywords: [item.slug, item.description].filter(Boolean).join(' '),
  }));
  const familyOptions = familyItems.map(([id, family]) => ({
    value: id,
    label: family.title,
    keywords: family.description || '',
  }));

  const saveTrack = useMutation({
    mutationFn: (body) =>
      editingTrackId
        ? apiClient.patch(`/tracks/${editingTrackId}`, body)
        : apiClient.post('/tracks', body),
    onMutate: () => setNotice(''),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tracks'] });
      qc.invalidateQueries({ queryKey: ['track'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      setNotice(editingTrackId ? 'Track updated.' : 'Track added.');
      setEditingTrackId(null);
      setForm(emptyTrackForm);
    },
  });

  const deleteTrack = useMutation({
    mutationFn: (id) => apiClient.delete(`/tracks/${id}`),
    onMutate: () => setNotice(''),
    onSuccess: (_result, deletedId) => {
      qc.invalidateQueries({ queryKey: ['tracks'] });
      qc.invalidateQueries({ queryKey: ['track'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      if (editingTrackId === deletedId) {
        setEditingTrackId(null);
        setForm(emptyTrackForm);
      }
      if (track === deletedId) {
        setTrack('');
      }
      setNotice('Track deleted.');
    },
  });

  const createSkill = useMutation({
    mutationFn: (body) => apiClient.post('/tracks/skills', body),
    onMutate: () => setNotice(''),
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: ['skills'] });
      setSkill({ slug: '', name: '', description: '' });
      if (result?.skill?.id) {
        setSkillToLink(result.skill.id);
      }
      setNotice('Skill added.');
    },
  });

  const linkSkill = useMutation({
    mutationFn: () => {
      const selectedTrack = trackItems.find((t) => t.id === track);
      const existingLink = selectedTrack?.skills?.find((item) => item.skillId === skillToLink);
      const maxOrder = Math.max(
        0,
        ...(selectedTrack?.skills || []).map((item) => Number(item.order) || 0),
      );
      return apiClient.post(`/tracks/${track}/skills`, {
        skillId: skillToLink,
        order: existingLink ? existingLink.order : maxOrder + 1,
      });
    },
    onMutate: () => setNotice(''),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tracks'] });
      qc.invalidateQueries({ queryKey: ['track'] });
      setNotice('Skill linked to track.');
    },
  });

  const createStage = useMutation({
    mutationFn: (body) => apiClient.post(`/tracks/${track}/stages`, body),
    onMutate: () => setNotice(''),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tracks'] });
      qc.invalidateQueries({ queryKey: ['track'] });
      setStage((current) => ({
        title: '',
        description: '',
        order: (Number(current.order) || 0) + 1,
        estimatedHours: 12,
        skillIds: [],
      }));
      setNotice('Roadmap stage added.');
      setStageValidationError('');
    },
  });

  const saveResource = useMutation({
    mutationFn: (body) =>
      editingResourceId
        ? apiClient.patch(`/resources/${editingResourceId}`, body)
        : apiClient.post('/resources', body),
    onMutate: () => setNotice(''),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['resources'] });
      qc.invalidateQueries({ queryKey: ['track'] });
      setNotice(
        editingResourceId
          ? 'Resource updated.'
          : 'Resource added with its access evidence.',
      );
      setEditingResourceId(null);
      setResource(emptyResource);
      setResourceValidationError('');
    },
  });

  const deleteResource = useMutation({
    mutationFn: (id) => apiClient.delete(`/resources/${id}`),
    onMutate: () => setNotice(''),
    onSuccess: (_result, deletedId) => {
      qc.invalidateQueries({ queryKey: ['resources'] });
      qc.invalidateQueries({ queryKey: ['track'] });
      if (editingResourceId === deletedId) {
        setEditingResourceId(null);
        setResource(emptyResource);
        setResourceValidationError('');
      }
      setNotice('Resource deleted.');
    },
  });

  const queryError = me.error || tracks.error || skills.error || resources.error;
  const retryQueries = () =>
    Promise.all([me.refetch(), tracks.refetch(), skills.refetch(), resources.refetch()]);

  if (me.isPending || tracks.isPending || skills.isPending || resources.isPending) {
    return <LoadingState label="Loading catalog management…" />;
  }
  if (queryError) return <ErrorState error={queryError} onRetry={retryQueries} />;
  if (me.data?.user?.role !== 'ADMIN') {
    return (
      <ErrorState
        error={{ message: 'Administrator access is required for catalog management.' }}
      />
    );
  }

  const resetMutationErrors = () => {
    saveTrack.reset();
    deleteTrack.reset();
    createSkill.reset();
    linkSkill.reset();
    createStage.reset();
    saveResource.reset();
    deleteResource.reset();
  };

  const selectTrackForStructure = (trackId) => {
    setTrack(trackId);
    const chosen = trackItems.find((item) => item.id === trackId);
    const maxStageOrder = Math.max(
      0,
      ...(chosen?.stages || []).map((item) => Number(item.order) || 0),
    );
    setStage((current) => ({ ...current, order: maxStageOrder + 1 }));
  };

  const beginTrackEdit = (item) => {
    resetMutationErrors();
    setActiveTab('tracks');
    setEditingTrackId(item.id);
    setForm({
      slug: item.slug,
      title: item.title,
      category: item.category,
      description: item.description,
      difficulty: item.difficulty,
      estimatedWeeks: item.estimatedWeeks,
      familyId: item.familyId || '',
      active: item.active !== false,
    });
  };

  const beginResourceEdit = (item) => {
    resetMutationErrors();
    setActiveTab('resources');
    setEditingResourceId(item.id);
    setResourceValidationError('');
    setResource({
      name: item.name,
      description: item.description,
      url: item.url,
      verificationEvidenceUrl: item.verificationEvidenceUrl || '',
      type: item.type,
      difficulty: item.difficulty,
      provider: item.provider || '',
      pricing: item.pricing || 'FREE',
      language: item.language || 'English',
      languages: Array.isArray(item.languages)
        ? [...new Set(item.languages)]
        : [item.language || 'English'],
      familyIds: [...new Set((item.families || []).map((link) => link.family.id))],
      skillIds: [...new Set((item.resourceSkills || []).map((link) => link.skillId))],
    });
  };

  const mutationError = [
    saveTrack,
    deleteTrack,
    createSkill,
    linkSkill,
    createStage,
    saveResource,
    deleteResource,
  ].find((item) => item.isError)?.error;

  return (
    <div className="animate-fade-up">
      <PageHeader
        grid
        eyebrow="Catalog management"
        title="Keep the learning paths useful"
        text="Curate tracks, reusable skills, and resources with reviewed access evidence before they appear in learner search."
      />

      {notice && (
        <p
          role="status"
          className="mb-4 rounded-[var(--radius-md)] border border-status-ok-border bg-status-ok-bg p-3 text-sm text-status-ok"
        >
          {notice}
        </p>
      )}
      {mutationError && (
        <p
          role="alert"
          className="mb-4 rounded-[var(--radius-md)] border border-status-error-border bg-status-error-bg p-3 text-sm text-status-error"
        >
          {mutationError.message || 'The requested change could not be saved.'}
        </p>
      )}

      <Tabs
        ariaLabel="Admin catalog sections"
        activeTab={activeTab}
        onChange={(tab) => {
          resetMutationErrors();
          setActiveTab(tab);
        }}
        tabs={[
          { id: 'tracks', label: 'Tracks', count: trackItems.length },
          { id: 'skills', label: 'Skills & Stages', count: skillItems.length },
          { id: 'resources', label: 'Resources', count: resourceTotal },
        ]}
      />

      <div className={activeTab === 'tracks' ? 'grid gap-6 lg:grid-cols-2' : 'hidden'}>
        <Card>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-bold text-ink">Existing tracks</h2>
            <span className="font-mono text-xs text-ink-subtle">{filteredTrackItems.length} tracks</span>
          </div>
          <input
            aria-label="Search existing tracks"
            value={trackSearch}
            onChange={(event) => setTrackSearch(event.target.value)}
            placeholder="Search tracks by title, slug, or category"
            className={`${filterFieldClass} mt-4`}
          />
          <ul className="mt-4 divide-y divide-border-subtle">
            {filteredTrackItems.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <span className="font-medium text-ink">{item.title}</span>{' '}
                  <Badge variant={item.active ? 'ok' : 'neutral'}>
                    {item.active ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Button variant="secondary" size="sm" onClick={() => beginTrackEdit(item)}>
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={deleteTrack.isPending}
                    aria-label={`Delete ${item.title}`}
                    onClick={() => {
                      if (
                        typeof window === 'undefined' ||
                        window.confirm(`Delete track "${item.title}"? This also removes its stages and roadmaps.`)
                      ) {
                        deleteTrack.mutate(item.id);
                      }
                    }}
                  >
                    Delete
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          {!filteredTrackItems.length && (
            <p className="mt-4 text-sm text-ink-muted">No tracks match this search.</p>
          )}
        </Card>

        <Card>
          <h2 className="text-lg font-bold text-ink">
            {editingTrackId ? 'Edit technology track' : 'Add a technology track'}
          </h2>
          <form
            className="mt-4 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              const { slug, active, familyId, ...editable } = form;
              const payload = {
                ...editable,
                estimatedWeeks: Number(form.estimatedWeeks),
                familyId: familyId || null,
              };
              saveTrack.mutate(
                editingTrackId
                  ? { ...payload, active }
                  : { ...payload, slug },
              );
            }}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium text-ink">
                Title
                <input
                  required
                  value={form.title}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      title: e.target.value,
                      slug: editingTrackId
                        ? form.slug
                        : e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, '-')
                          .replace(/^-|-$/g, ''),
                    })
                  }
                  className={inputFieldClass}
                />
              </label>
              {!editingTrackId && (
                <label className="text-sm font-medium text-ink">
                  Slug
                  <input
                    required
                    pattern="[a-z0-9-]+"
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    className={inputFieldClass}
                  />
                </label>
              )}
              <label className="text-sm font-medium text-ink">
                Category
                <input
                  required
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className={inputFieldClass}
                />
              </label>
              <label className="text-sm font-medium text-ink">
                Difficulty
                <select
                  value={form.difficulty}
                  onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
                  className={inputFieldClass}
                >
                  {['BEGINNER', 'INTERMEDIATE', 'ADVANCED'].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
            </div>
            <label className="block text-sm font-medium text-ink">
              Description
              <textarea
                required
                minLength="20"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className={inputFieldClass}
              />
            </label>
            <label className="block text-sm font-medium text-ink">
              Estimated weeks
              <input
                type="number"
                min="1"
                max="300"
                value={form.estimatedWeeks}
                onChange={(e) => setForm({ ...form, estimatedWeeks: Number(e.target.value) })}
                className={inputFieldClass}
              />
            </label>
            <label className="block text-sm font-medium text-ink">
              Learning area (optional)
              <select
                value={form.familyId}
                onChange={(e) => setForm({ ...form, familyId: e.target.value })}
                className={inputFieldClass}
              >
                <option value="">Standalone track</option>
                {familyItems.map(([id, family]) => (
                  <option key={id} value={id}>
                    {family.title}
                  </option>
                ))}
              </select>
            </label>
            {editingTrackId && (
              <label className="flex items-center gap-2 pt-1 text-sm font-medium text-ink">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                  className="accent-[var(--brand-primary)]"
                />
                <span>Active in public catalog</span>
              </label>
            )}
            <div className="flex gap-2 pt-2">
              <Button type="submit" disabled={saveTrack.isPending}>
                {editingTrackId ? 'Save track' : 'Add track'}
              </Button>
              {editingTrackId && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    resetMutationErrors();
                    setEditingTrackId(null);
                    setForm(emptyTrackForm);
                  }}
                >
                  Cancel
                </Button>
              )}
            </div>
          </form>

          {editingTrack && (
            <div className="mt-6 space-y-4 border-t border-border-subtle pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-ink">Track structure</h3>
                <Link
                  to={`/tracks/${editingTrack.slug}`}
                  className="text-xs font-semibold text-brand hover:underline"
                >
                  View track page →
                </Link>
              </div>
              <div>
                <p className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
                  Attached skills ({editingTrack.skills?.length || 0})
                </p>
                {editingTrack.skills?.length ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {editingTrack.skills.map((link) => (
                      <Badge key={link.skillId} variant="neutral">
                        {link.order}. {link.skill?.name || link.skillId}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1.5 text-xs text-ink-subtle">No skills attached yet.</p>
                )}
              </div>
              <div>
                <p className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
                  Ordered roadmap stages ({editingTrack.stages?.length || 0})
                </p>
                {editingTrack.stages?.length ? (
                  <ol className="mt-2 space-y-1.5 text-xs text-ink-muted">
                    {editingTrack.stages.map((item) => (
                      <li
                        key={item.id}
                        className="rounded-[var(--radius-sm)] border border-border-subtle bg-surface px-3 py-2"
                      >
                        <span className="font-mono font-semibold text-brand">
                          Stage {item.order}
                        </span>{' '}
                        · <span className="font-medium text-ink">{item.title}</span>{' '}
                        <span className="font-mono text-ink-subtle">({item.estimatedHours}h)</span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="mt-1.5 text-xs text-ink-subtle">No roadmap stages added yet.</p>
                )}
              </div>
            </div>
          )}
        </Card>
      </div>

      <div className={activeTab === 'skills' ? 'grid gap-6 lg:grid-cols-2' : 'hidden'}>
        <Card>
          <h2 className="text-lg font-bold text-ink">Create and attach a skill</h2>
          <form
            className="mt-4 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              createSkill.mutate(skill);
            }}
          >
            <label className="block text-sm font-medium text-ink">
              Skill name
              <input
                required
                value={skill.name}
                onChange={(e) =>
                  setSkill({
                    ...skill,
                    name: e.target.value,
                    slug: e.target.value
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, '-')
                      .replace(/^-|-$/g, ''),
                  })
                }
                className={inputFieldClass}
              />
            </label>
            <label className="block text-sm font-medium text-ink">
              Description
              <input
                value={skill.description}
                onChange={(e) => setSkill({ ...skill, description: e.target.value })}
                className={inputFieldClass}
              />
            </label>
            <Button type="submit" disabled={createSkill.isPending}>
              Create skill
            </Button>
          </form>

          <div className="mt-6 border-t border-border-subtle pt-5">
            <label className="block text-sm font-medium text-ink">
              Choose track
              <select
                value={track}
                onChange={(e) => selectTrackForStructure(e.target.value)}
                className={inputFieldClass}
              >
                <option value="">Select track</option>
                {trackItems.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="mt-3 block text-sm font-medium text-ink">
              Choose skill
              <select
                value={skillToLink}
                onChange={(e) => setSkillToLink(e.target.value)}
                className={inputFieldClass}
              >
                <option value="">Select skill</option>
                {skillItems.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <Button
              className="mt-3"
              disabled={!track || !skillToLink || linkSkill.isPending}
              onClick={() => linkSkill.mutate()}
            >
              Attach skill
            </Button>

            {selectedTrackForSkills && (
              <div className="mt-5 space-y-3 border-t border-border-subtle pt-4">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
                    Skills attached to {selectedTrackForSkills.title} (
                    {selectedTrackForSkills.skills?.length || 0})
                  </p>
                  {selectedTrackForSkills.skills?.length ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {selectedTrackForSkills.skills.map((link) => (
                        <Badge key={link.skillId} variant="neutral">
                          {link.order}. {link.skill?.name || link.skillId}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-1 text-xs text-ink-subtle">No skills attached yet.</p>
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
                    Existing stages ({selectedTrackForSkills.stages?.length || 0})
                  </p>
                  {selectedTrackForSkills.stages?.length ? (
                    <ol className="mt-1.5 space-y-1 text-xs text-ink-muted">
                      {selectedTrackForSkills.stages.map((item) => (
                        <li key={item.id}>
                          <span className="font-mono font-semibold text-brand">
                            Stage {item.order}
                          </span>{' '}
                          · {item.title} ({item.estimatedHours}h)
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p className="mt-1 text-xs text-ink-subtle">No stages added yet.</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </Card>

        <Card>
          <h2 className="text-lg font-bold text-ink">Add an ordered roadmap stage</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Choose an existing track and assign its canonical skills to a new stage.
          </p>
          <form
            className="mt-4 grid gap-3 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (stage.skillIds.length === 0) {
                setStageValidationError('Select at least one skill for this stage.');
                return;
              }
              setStageValidationError('');
              const selected = skillItems.filter((s) => stage.skillIds.includes(s.id));
              createStage.mutate({
                title: stage.title,
                description: stage.description,
                order: Number(stage.order),
                estimatedHours: Number(stage.estimatedHours),
                topics: selected.map((s) => ({
                  skillId: s.id,
                  title: `Learn ${s.name}`,
                  description: s.description || `Practice ${s.name}.`,
                })),
              });
            }}
          >
            <label className="text-sm font-medium text-ink">
              Track
              <select
                required
                value={track}
                onChange={(e) => selectTrackForStructure(e.target.value)}
                className={inputFieldClass}
              >
                <option value="">Select track</option>
                {trackItems.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium text-ink">
              Stage title
              <input
                required
                minLength="2"
                value={stage.title}
                onChange={(e) => setStage({ ...stage, title: e.target.value })}
                className={inputFieldClass}
              />
            </label>
            <label className="text-sm font-medium text-ink">
              Sequence number
              <input
                required
                type="number"
                min="1"
                value={stage.order}
                onChange={(e) => setStage({ ...stage, order: e.target.value })}
                className={inputFieldClass}
              />
            </label>
            <label className="text-sm font-medium text-ink">
              Estimated hours
              <input
                required
                type="number"
                min="1"
                value={stage.estimatedHours}
                onChange={(e) => setStage({ ...stage, estimatedHours: e.target.value })}
                className={inputFieldClass}
              />
            </label>
            <label className="text-sm font-medium text-ink sm:col-span-2">
              Stage description
              <textarea
                value={stage.description}
                onChange={(e) => setStage({ ...stage, description: e.target.value })}
                className={inputFieldClass}
              />
            </label>
            <MultiSelect
              label="Stage skills"
              required
              options={skillOptions}
              selected={stage.skillIds}
              onChange={(skillIds) => {
                setStage({ ...stage, skillIds });
                if (skillIds.length > 0) setStageValidationError('');
              }}
              placeholder="Choose skills"
              searchPlaceholder="Search skills…"
              searchAriaLabel="Search stage skills"
              loadingMessage="Loading skills…"
              emptyMessage="No skills are available yet."
              noResultsMessage="No skills match your search."
              itemLabel="skill"
              validationError={stageValidationError}
              className="block sm:col-span-2"
            />
            <div>
              <Button type="submit" disabled={!track || createStage.isPending}>
                Add stage
              </Button>
            </div>
          </form>
        </Card>
      </div>

      <div className={activeTab === 'resources' ? 'grid gap-6 lg:grid-cols-2' : 'hidden'}>
        <Card>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-bold text-ink">Existing resources</h2>
            <span className="font-mono text-xs text-ink-subtle">{resourceTotal} resources</span>
          </div>
          <input
            aria-label="Search resources by title, provider, or skill"
            value={resourceSearch}
            onChange={(event) => {
              setResourceSearch(event.target.value);
              setResourcePage(1);
            }}
            placeholder="Search resources by title, provider, or skill"
            className={`${filterFieldClass} mt-4`}
          />
          <ul className="mt-2 divide-y divide-border-subtle">
            {resourceItems.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <span className="text-sm font-medium text-ink">{item.name}</span>
                  {item.verificationStatus &&
                    !['VERIFIED_FREE', 'VERIFIED'].includes(item.verificationStatus) && (
                      <Badge variant="warn" className="ml-2">
                        {item.verificationStatus.toLowerCase()}
                      </Badge>
                    )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Button variant="secondary" size="sm" onClick={() => beginResourceEdit(item)}>
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={deleteResource.isPending}
                    aria-label={`Delete ${item.name}`}
                    onClick={() => {
                      if (
                        typeof window === 'undefined' ||
                        window.confirm(`Delete resource "${item.name}"?`)
                      ) {
                        deleteResource.mutate(item.id);
                      }
                    }}
                  >
                    Delete
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          {!resourceItems.length && (
            <p className="mt-4 text-sm text-ink-muted">No verified resources match this search.</p>
          )}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
            <p className="font-mono text-xs text-ink-muted">
              Page {resourcePage} of {resourcePages} · {resourceTotal} resources
            </p>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={resourcePage <= 1 || resources.isFetching}
                onClick={() => setResourcePage((page) => Math.max(1, page - 1))}
              >
                Previous
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={resourcePage >= resourcePages || resources.isFetching}
                onClick={() => setResourcePage((page) => page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </Card>

        <Card>
          <h2 className="text-lg font-bold text-ink">
            {editingResourceId ? 'Edit resource' : 'Add a curated resource'}
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Record the provider, language, pricing, learning areas, and a public access evidence
            link for review.
          </p>
          <form
            className="mt-4 grid gap-3 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (resource.skillIds.length === 0) {
                setResourceValidationError('Select at least one related skill.');
                return;
              }
              setResourceValidationError('');
              saveResource.mutate(resource);
            }}
          >
            <label className="text-sm font-medium text-ink">
              Resource name
              <input
                required
                value={resource.name}
                onChange={(e) => setResource({ ...resource, name: e.target.value })}
                className={inputFieldClass}
              />
            </label>
            <label className="text-sm font-medium text-ink">
              Resource URL
              <input
                required
                type="url"
                value={resource.url}
                onChange={(e) => setResource({ ...resource, url: e.target.value })}
                className={inputFieldClass}
              />
            </label>
            <label className="text-sm font-medium text-ink">
              Provider
              <input
                value={resource.provider}
                onChange={(e) => setResource({ ...resource, provider: e.target.value })}
                className={inputFieldClass}
              />
            </label>
            <label className="text-sm font-medium text-ink">
              Pricing classification
              <select
                value={resource.pricing}
                onChange={(e) => setResource({ ...resource, pricing: e.target.value })}
                className={inputFieldClass}
              >
                {['FREE', 'FREEMIUM', 'PAID', 'UNKNOWN'].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium text-ink">
              Access evidence URL
              <input
                required
                type="url"
                value={resource.verificationEvidenceUrl}
                onChange={(e) =>
                  setResource({ ...resource, verificationEvidenceUrl: e.target.value })
                }
                className={inputFieldClass}
              />
            </label>
            <label className="text-sm font-medium text-ink">
              Format
              <select
                value={resource.type}
                onChange={(e) => setResource({ ...resource, type: e.target.value })}
                className={inputFieldClass}
              >
                {RESOURCE_TYPES.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium text-ink">
              Difficulty
              <select
                value={resource.difficulty}
                onChange={(e) => setResource({ ...resource, difficulty: e.target.value })}
                className={inputFieldClass}
              >
                {['BEGINNER', 'INTERMEDIATE', 'ADVANCED'].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium text-ink">
              Primary language
              <select
                value={resource.language}
                onChange={(e) => setResource({ ...resource, language: e.target.value })}
                className={inputFieldClass}
              >
                <option>English</option>
                <option>Arabic</option>
              </select>
            </label>
            <MultiSelect
              label="Available languages"
              options={LANGUAGE_OPTIONS}
              selected={resource.languages}
              onChange={(languages) => setResource({ ...resource, languages })}
              placeholder="Choose languages"
              searchPlaceholder="Search languages…"
              searchAriaLabel="Search available languages"
              emptyMessage="No languages are available."
              noResultsMessage="No languages match your search."
              itemLabel="language"
              hint="Select every language the resource is available in."
              className="block sm:col-span-2"
            />
            <MultiSelect
              label="Learning areas"
              options={familyOptions}
              selected={resource.familyIds}
              onChange={(familyIds) => setResource({ ...resource, familyIds })}
              placeholder="Choose learning areas"
              searchPlaceholder="Search learning areas…"
              searchAriaLabel="Search learning areas"
              emptyMessage="No learning areas are available yet."
              noResultsMessage="No learning areas match your search."
              itemLabel="learning area"
              hint="Link this resource to one or more technology families."
              className="block sm:col-span-2"
            />
            <label className="block text-sm font-medium text-ink sm:col-span-2">
              Description
              <textarea
                required
                minLength="10"
                value={resource.description}
                onChange={(e) => setResource({ ...resource, description: e.target.value })}
                className={inputFieldClass}
              />
            </label>
            <MultiSelect
              label="Related skills"
              required
              options={skillOptions}
              selected={resource.skillIds}
              onChange={(skillIds) => {
                setResource({ ...resource, skillIds });
                if (skillIds.length > 0) setResourceValidationError('');
              }}
              placeholder="Choose related skills"
              searchPlaceholder="Search skills…"
              searchAriaLabel="Search related skills"
              loadingMessage="Loading skills…"
              emptyMessage="No skills are available yet."
              noResultsMessage="No skills match your search."
              itemLabel="skill"
              validationError={resourceValidationError}
              className="block sm:col-span-2"
            />
            <div className="flex gap-2 pt-2">
              <Button type="submit" disabled={saveResource.isPending}>
                {editingResourceId ? 'Save resource' : 'Add resource'}
              </Button>
              {editingResourceId && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    resetMutationErrors();
                    setEditingResourceId(null);
                    setResource(emptyResource);
                    setResourceValidationError('');
                  }}
                >
                  Cancel
                </Button>
              )}
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
