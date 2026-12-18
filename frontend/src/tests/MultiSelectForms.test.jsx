import { QueryClient } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppProviders } from '../app/providers.jsx';
import { AdminPage } from '../pages/AdminPage.jsx';
import { ProfilePage } from '../pages/ProfilePage.jsx';

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
}

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function renderPage(page) {
  return render(
    <AppProviders queryClient={createTestQueryClient()}>
      <MemoryRouter>{page}</MemoryRouter>
    </AppProviders>,
  );
}

const TRACKS = [
  {
    id: 'track-1',
    slug: 'frontend-development',
    title: 'Frontend Development',
    category: 'Development',
    difficulty: 'BEGINNER',
    familyId: 'family-1',
    family: { id: 'family-1', slug: 'web', title: 'Web Development', description: 'Build interfaces.' },
  },
  {
    id: 'track-2',
    slug: 'backend-development',
    title: 'Backend Development',
    category: 'Development',
    difficulty: 'INTERMEDIATE',
    familyId: 'family-1',
    family: { id: 'family-1', slug: 'web', title: 'Web Development', description: 'Build interfaces.' },
  },
  {
    id: 'track-3',
    slug: 'data-analysis',
    title: 'Data Analysis',
    category: 'Data',
    difficulty: 'INTERMEDIATE',
    familyId: 'family-2',
    family: { id: 'family-2', slug: 'data-ai', title: 'Data & AI', description: 'Work with data.' },
  },
  {
    id: 'track-4',
    slug: 'cloud-computing',
    title: 'Cloud Computing',
    category: 'Infrastructure',
    difficulty: 'ADVANCED',
    familyId: 'family-3',
    family: { id: 'family-3', slug: 'cloud-devops', title: 'Cloud & DevOps', description: 'Operate systems.' },
  },
  {
    id: 'track-5',
    slug: 'mobile-development',
    title: 'Mobile Development',
    category: 'Development',
    difficulty: 'BEGINNER',
    familyId: 'family-1',
    family: { id: 'family-1', slug: 'web', title: 'Web Development', description: 'Build interfaces.' },
  },
  {
    id: 'track-6',
    slug: 'devops-engineering',
    title: 'DevOps Engineering',
    category: 'Infrastructure',
    difficulty: 'INTERMEDIATE',
    familyId: 'family-3',
    family: { id: 'family-3', slug: 'cloud-devops', title: 'Cloud & DevOps', description: 'Operate systems.' },
  },
  {
    id: 'track-7',
    slug: 'cybersecurity',
    title: 'Cybersecurity',
    category: 'Security',
    difficulty: 'ADVANCED',
    familyId: 'family-4',
    family: { id: 'family-4', slug: 'security', title: 'Cybersecurity', description: 'Protect systems.' },
  },
  {
    id: 'track-8',
    slug: 'ui-ux-design',
    title: 'UI/UX Design',
    category: 'Design',
    difficulty: 'BEGINNER',
    familyId: 'family-5',
    family: { id: 'family-5', slug: 'design', title: 'Design', description: 'Design experiences.' },
  },
];

const SKILLS = [
  { id: 'skill-1', name: 'React', description: 'Build component interfaces.' },
  { id: 'skill-2', name: 'Node.js', description: 'Write server-side JavaScript.' },
  { id: 'skill-3', name: 'TypeScript', description: 'Add static types.' },
  { id: 'skill-4', name: 'SQL', description: 'Query relational databases.' },
  { id: 'skill-5', name: 'Python', description: 'Script and analyze data.' },
  { id: 'skill-6', name: 'Docker', description: 'Package applications in containers.' },
  { id: 'skill-7', name: 'Kubernetes', description: 'Orchestrate containers.' },
  { id: 'skill-8', name: 'Figma', description: 'Create interface designs.' },
];

function profileUser(trackIds, weeklyHours = 5) {
  return {
    id: 'learner-1',
    name: 'Test Learner',
    email: 'learner@example.test',
    role: 'LEARNER',
    preferences: {
      experienceLevel: 'BEGINNER',
      weeklyHours,
      interests: [],
      goalNote: '',
      careerGoal: '',
      background: '',
      preferredLanguage: 'English',
      preferredResourceTypes: [],
      preferredPricing: ['FREE'],
      tracks: trackIds.map((trackId) => ({
        trackId,
        track: TRACKS.find((track) => track.id === trackId),
      })),
    },
  };
}

function mockAdminCatalog(overrides = {}) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, options = {}) => {
    const url = String(input);
    const method = options.method || 'GET';
    if (overrides.handle) {
      const handled = overrides.handle({ url, method, options });
      if (handled) return handled;
    }
    if (url.endsWith('/auth/me')) {
      return jsonResponse({
        user: { id: 'admin-1', name: 'Admin', email: 'admin@example.test', role: 'ADMIN' },
      });
    }
    if (url.endsWith('/tracks/skills')) {
      return jsonResponse({ skills: SKILLS });
    }
    if (url.split('?')[0].endsWith('/tracks')) {
      return jsonResponse({ tracks: TRACKS });
    }
    if (url.split('?')[0].endsWith('/resources') && method === 'GET') {
      return jsonResponse({
        resources: overrides.resources || [],
        pagination: { page: 1, pageSize: 12, total: (overrides.resources || []).length, pages: 1 },
      });
    }
    return jsonResponse({ error: { code: 'NOT_FOUND', message: `Unexpected ${method} ${url}` } }, 404);
  });
}

describe('MultiSelect form integrations', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('persists ordinary-click track selections, restores them on reopen, and keeps them when editing another field', async () => {
    window.localStorage.setItem('techpath-token', 'learner-token');
    let savedTrackIds = ['track-1'];
    let savedHours = 5;
    const patchBodies = [];

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, options = {}) => {
      const url = String(input);
      const method = options.method || 'GET';
      if (url.endsWith('/auth/me')) {
        return jsonResponse({ user: profileUser(savedTrackIds, savedHours) });
      }
      if (url.endsWith('/tracks')) {
        return jsonResponse({ tracks: TRACKS });
      }
      if (url.endsWith('/auth/preferences') && method === 'PATCH') {
        const body = JSON.parse(options.body);
        patchBodies.push(body);
        savedTrackIds = body.selectedTrackIds;
        savedHours = body.weeklyHours;
        return jsonResponse({ preferences: { ...body } });
      }
      return jsonResponse({ error: { code: 'NOT_FOUND', message: `Unexpected ${method} ${url}` } }, 404);
    });

    const user = userEvent.setup();
    const firstRender = renderPage(<ProfilePage />);

    const trigger = await screen.findByRole('button', {
      name: /selected learning tracks.*1 track selected/i,
    });
    expect(screen.getByRole('button', { name: 'Remove Frontend Development' })).toBeInTheDocument();

    await user.click(trigger);
    const group = screen.getByRole('group', { name: 'Selected learning tracks' });
    expect(within(group).getByRole('checkbox', { name: /frontend development/i })).toBeChecked();
    expect(within(group).getByRole('checkbox', { name: /backend development/i })).not.toBeChecked();

    await user.click(within(group).getByRole('checkbox', { name: /backend development/i }));
    await user.click(within(group).getByRole('checkbox', { name: /data analysis/i }));
    expect(trigger).toHaveTextContent('3 tracks selected');
    expect(screen.getByRole('group', { name: 'Selected learning tracks' })).toBeInTheDocument();

    await user.click(within(group).getByRole('checkbox', { name: /backend development/i }));
    expect(trigger).toHaveTextContent('2 tracks selected');

    await user.type(screen.getByRole('searchbox', { name: 'Search learning tracks' }), 'cloud');
    expect(within(group).queryByRole('checkbox', { name: /frontend development/i })).not.toBeInTheDocument();
    await user.click(within(group).getByRole('checkbox', { name: /cloud computing/i }));
    expect(trigger).toHaveTextContent('3 tracks selected');
    expect(screen.getByRole('group', { name: 'Selected learning tracks' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Done' }));

    await user.click(screen.getByRole('button', { name: 'Remove Frontend Development' }));
    expect(trigger).toHaveTextContent('2 tracks selected');

    const hoursInput = screen.getByLabelText('Hours per week');
    await user.clear(hoursInput);
    await user.type(hoursInput, '7');
    await user.click(screen.getByRole('button', { name: 'Save preferences' }));

    await waitFor(() => expect(patchBodies).toHaveLength(1));
    expect(patchBodies[0].selectedTrackIds).toEqual(['track-3', 'track-4']);
    expect(new Set(patchBodies[0].selectedTrackIds).size).toBe(2);
    expect(patchBodies[0].weeklyHours).toBe(7);
    expect(await screen.findByText('Preferences saved.')).toBeInTheDocument();

    firstRender.unmount();

    renderPage(<ProfilePage />);
    const reopenedTrigger = await screen.findByRole('button', {
      name: /selected learning tracks.*2 tracks selected/i,
    });
    expect(screen.getByRole('button', { name: 'Remove Data Analysis' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove Cloud Computing' })).toBeInTheDocument();

    await user.click(reopenedTrigger);
    const reopenedGroup = screen.getByRole('group', { name: 'Selected learning tracks' });
    expect(within(reopenedGroup).getByRole('checkbox', { name: /data analysis/i })).toBeChecked();
    expect(within(reopenedGroup).getByRole('checkbox', { name: /cloud computing/i })).toBeChecked();
    expect(within(reopenedGroup).getByRole('checkbox', { name: /frontend development/i })).not.toBeChecked();
    await user.click(within(reopenedGroup).getByRole('checkbox', { name: /ui\/ux design/i }));
    await user.click(screen.getByRole('button', { name: 'Done' }));
    expect(reopenedTrigger).toHaveTextContent('3 tracks selected');

    const reopenedHours = screen.getByLabelText('Hours per week');
    await user.clear(reopenedHours);
    await user.type(reopenedHours, '9');
    await user.click(screen.getByRole('button', { name: 'Save preferences' }));

    await waitFor(() => expect(patchBodies).toHaveLength(2));
    expect(patchBodies[1].weeklyHours).toBe(9);
    expect(patchBodies[1].selectedTrackIds).toEqual(['track-3', 'track-4', 'track-8']);
    expect(savedTrackIds).toEqual(['track-3', 'track-4', 'track-8']);
    expect(savedHours).toBe(9);
  });

  it('creates a resource with multiple languages, learning areas, and skills using ordinary clicks and search', async () => {
    const posted = [];
    const fetchMock = mockAdminCatalog({
      handle: ({ url, method, options }) => {
        if (url.endsWith('/resources') && method === 'POST') {
          const body = JSON.parse(options.body);
          posted.push(body);
          return jsonResponse({ resource: { id: 'resource-new', ...body } }, 201);
        }
        return null;
      },
    });
    const user = userEvent.setup();
    renderPage(<AdminPage />);

    await screen.findByRole('heading', { name: 'Keep the learning paths useful' });
    await user.click(screen.getByRole('tab', { name: /resources/i }));
    const card = screen.getByRole('heading', { name: 'Add a curated resource' }).closest('section');

    await user.type(within(card).getByLabelText('Resource name'), 'Multi-select resource');
    await user.type(within(card).getByLabelText('Resource URL'), 'https://example.test/multi');
    await user.type(within(card).getByLabelText('Access evidence URL'), 'https://example.test/evidence');
    await user.type(
      within(card).getByLabelText('Description'),
      'A resource used to verify multi-select behavior.',
    );

    const languageTrigger = within(card).getByRole('button', {
      name: /available languages/i,
    });
    expect(languageTrigger).toHaveTextContent('1 language selected');
    await user.click(languageTrigger);
    const languageGroup = within(card).getByRole('group', { name: 'Available languages' });
    expect(within(languageGroup).getByRole('checkbox', { name: 'English' })).toBeChecked();
    await user.click(within(languageGroup).getByRole('checkbox', { name: 'Arabic' }));
    expect(within(languageGroup).getByRole('checkbox', { name: 'English' })).toBeChecked();
    expect(within(languageGroup).getByRole('checkbox', { name: 'Arabic' })).toBeChecked();
    expect(languageTrigger).toHaveTextContent('2 languages selected');
    await user.click(within(card).getByRole('button', { name: 'Done' }));

    const familyTrigger = within(card).getByRole('button', {
      name: /learning areas/i,
    });
    await user.click(familyTrigger);
    const familyGroup = within(card).getByRole('group', { name: 'Learning areas' });
    await user.click(within(familyGroup).getByRole('checkbox', { name: /web development/i }));
    await user.click(within(familyGroup).getByRole('checkbox', { name: /data & ai/i }));
    await user.click(within(familyGroup).getByRole('checkbox', { name: /web development/i }));
    expect(within(familyGroup).getByRole('checkbox', { name: /web development/i })).not.toBeChecked();
    await user.click(within(familyGroup).getByRole('checkbox', { name: /web development/i }));
    expect(familyTrigger).toHaveTextContent('2 learning areas selected');
    expect(within(card).getByRole('group', { name: 'Learning areas' })).toBeInTheDocument();
    await user.click(within(card).getByRole('button', { name: 'Done' }));

    await user.click(within(card).getByRole('button', { name: 'Add resource' }));
    expect(
      await within(card).findByText('Select at least one related skill.'),
    ).toBeInTheDocument();
    expect(posted).toHaveLength(0);

    const skillTrigger = within(card).getByRole('button', { name: /related skills/i });
    await user.click(skillTrigger);
    const skillGroup = within(card).getByRole('group', { name: 'Related skills' });
    const search = within(card).getByRole('searchbox', { name: 'Search related skills' });
    await user.type(search, 'React');
    expect(within(skillGroup).queryByRole('checkbox', { name: /node\.js/i })).not.toBeInTheDocument();
    await user.click(within(skillGroup).getByRole('checkbox', { name: /react/i }));
    await user.click(within(skillGroup).getByRole('checkbox', { name: /react/i }));
    await user.click(within(skillGroup).getByRole('checkbox', { name: /react/i }));
    await user.clear(search);
    await user.type(search, 'Node');
    await user.click(within(skillGroup).getByRole('checkbox', { name: /node\.js/i }));
    await user.clear(search);
    await user.type(search, 'Docker');
    await user.click(within(skillGroup).getByRole('checkbox', { name: /docker/i }));
    expect(skillTrigger).toHaveTextContent('3 skills selected');
    expect(within(card).queryByText('Select at least one related skill.')).not.toBeInTheDocument();
    await user.click(within(card).getByRole('button', { name: 'Done' }));

    await user.click(within(card).getByRole('button', { name: 'Add resource' }));
    await waitFor(() => expect(posted).toHaveLength(1));
    expect(posted[0]).toMatchObject({
      name: 'Multi-select resource',
      url: 'https://example.test/multi',
      verificationEvidenceUrl: 'https://example.test/evidence',
      language: 'English',
    });
    expect(posted[0].languages).toEqual(['English', 'Arabic']);
    expect([...posted[0].familyIds].sort()).toEqual(['family-1', 'family-2']);
    expect(posted[0].skillIds).toEqual(['skill-1', 'skill-2', 'skill-6']);
    expect(new Set(posted[0].languages).size).toBe(2);
    expect(new Set(posted[0].familyIds).size).toBe(2);
    expect(new Set(posted[0].skillIds).size).toBe(3);
    expect(await screen.findByText('Resource added with its access evidence.')).toBeInTheDocument();
    expect(
      fetchMock.mock.calls.some(
        ([url, options]) => String(url).endsWith('/resources') && options.method === 'POST',
      ),
    ).toBe(true);
  });

  it('restores saved resource multi-selections when editing and saves relationship changes without dropping existing ones', async () => {
    const existing = {
      id: 'resource-1',
      name: 'Existing Multi Resource',
      description: 'An existing resource with several linked records.',
      url: 'https://example.test/existing',
      verificationEvidenceUrl: 'https://example.test/existing-evidence',
      type: 'DOCUMENTATION',
      difficulty: 'BEGINNER',
      provider: 'Example',
      pricing: 'FREE',
      language: 'English',
      languages: ['English', 'Arabic'],
      skillIds: ['skill-1', 'skill-2'],
      families: [
        { family: { id: 'family-1', title: 'Web Development' } },
        { family: { id: 'family-2', title: 'Data & AI' } },
      ],
      resourceSkills: [
        { skillId: 'skill-1' },
        { skillId: 'skill-2' },
      ],
    };
    let patchBody = null;
    mockAdminCatalog({
      resources: [existing],
      handle: ({ url, method, options }) => {
        if (url.endsWith('/resources/resource-1') && method === 'PATCH') {
          patchBody = JSON.parse(options.body);
          return jsonResponse({ resource: { ...existing, ...patchBody } });
        }
        return null;
      },
    });
    const user = userEvent.setup();
    renderPage(<AdminPage />);

    await screen.findByRole('heading', { name: 'Keep the learning paths useful' });
    await user.click(screen.getByRole('tab', { name: /resources/i }));
    const listCard = screen
      .getByRole('heading', { name: 'Existing resources' })
      .closest('section');
    await user.click(within(listCard).getByRole('button', { name: 'Edit' }));
    const card = screen.getByRole('heading', { name: 'Edit resource' }).closest('section');

    const languageTrigger = within(card).getByRole('button', { name: /available languages/i });
    const familyTrigger = within(card).getByRole('button', { name: /learning areas/i });
    const skillTrigger = within(card).getByRole('button', { name: /related skills/i });
    expect(languageTrigger).toHaveTextContent('2 languages selected');
    expect(familyTrigger).toHaveTextContent('2 learning areas selected');
    expect(skillTrigger).toHaveTextContent('2 skills selected');
    expect(within(card).getByRole('button', { name: 'Remove English' })).toBeInTheDocument();
    expect(within(card).getByRole('button', { name: 'Remove Arabic' })).toBeInTheDocument();
    expect(within(card).getByRole('button', { name: 'Remove Web Development' })).toBeInTheDocument();
    expect(within(card).getByRole('button', { name: 'Remove Data & AI' })).toBeInTheDocument();
    expect(within(card).getByRole('button', { name: 'Remove React' })).toBeInTheDocument();
    expect(within(card).getByRole('button', { name: 'Remove Node.js' })).toBeInTheDocument();

    await user.click(familyTrigger);
    const familyGroup = within(card).getByRole('group', { name: 'Learning areas' });
    expect(within(familyGroup).getByRole('checkbox', { name: /web development/i })).toBeChecked();
    expect(within(familyGroup).getByRole('checkbox', { name: /data & ai/i })).toBeChecked();
    expect(within(familyGroup).getByRole('checkbox', { name: /cloud & devops/i })).not.toBeChecked();
    await user.click(within(familyGroup).getByRole('checkbox', { name: /data & ai/i }));
    await user.click(within(familyGroup).getByRole('checkbox', { name: /cloud & devops/i }));
    expect(familyTrigger).toHaveTextContent('2 learning areas selected');
    await user.click(within(card).getByRole('button', { name: 'Done' }));

    const nameInput = within(card).getByLabelText('Resource name');
    await user.clear(nameInput);
    await user.type(nameInput, 'Renamed Multi Resource');
    await user.click(within(card).getByRole('button', { name: 'Save resource' }));

    await waitFor(() => expect(patchBody).not.toBeNull());
    expect(patchBody).toMatchObject({
      name: 'Renamed Multi Resource',
      language: 'English',
      languages: ['English', 'Arabic'],
      familyIds: ['family-1', 'family-3'],
      skillIds: ['skill-1', 'skill-2'],
    });
    expect(await screen.findByText('Resource updated.')).toBeInTheDocument();
  });

  it('requires and submits multiple stage skills without closing the list after each click', async () => {
    let stageBody = null;
    mockAdminCatalog({
      handle: ({ url, method, options }) => {
        if (url.endsWith('/tracks/track-2/stages') && method === 'POST') {
          stageBody = JSON.parse(options.body);
          return jsonResponse({ stage: { id: 'stage-new', ...stageBody } }, 201);
        }
        return null;
      },
    });
    const user = userEvent.setup();
    renderPage(<AdminPage />);

    await screen.findByRole('heading', { name: 'Keep the learning paths useful' });
    await user.click(screen.getByRole('tab', { name: /skills & stages/i }));
    const card = screen
      .getByRole('heading', { name: 'Add an ordered roadmap stage' })
      .closest('section');

    await user.selectOptions(within(card).getByLabelText('Track'), 'track-2');
    await user.type(within(card).getByLabelText('Stage title'), 'Core foundations');
    await user.click(within(card).getByRole('button', { name: 'Add stage' }));
    expect(
      await within(card).findByText('Select at least one skill for this stage.'),
    ).toBeInTheDocument();
    expect(stageBody).toBeNull();

    const stageTrigger = within(card).getByRole('button', { name: /stage skills/i });
    await user.click(stageTrigger);
    const group = within(card).getByRole('group', { name: 'Stage skills' });
    await user.click(within(group).getByRole('checkbox', { name: /react/i }));
    await user.click(within(group).getByRole('checkbox', { name: /node\.js/i }));
    expect(stageTrigger).toHaveTextContent('2 skills selected');
    expect(within(card).getByRole('group', { name: 'Stage skills' })).toBeInTheDocument();
    expect(
      within(card).queryByText('Select at least one skill for this stage.'),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Done' }));

    await user.click(within(card).getByRole('button', { name: 'Add stage' }));
    await waitFor(() => expect(stageBody).not.toBeNull());
    expect(stageBody).toMatchObject({
      title: 'Core foundations',
      order: 1,
      estimatedHours: 12,
    });
    expect(stageBody.topics.map((topic) => topic.skillId)).toEqual(['skill-1', 'skill-2']);
    expect(stageBody.topics.map((topic) => topic.title)).toEqual(['Learn React', 'Learn Node.js']);
    expect(await screen.findByText('Roadmap stage added.')).toBeInTheDocument();
  });

  it('shows attached skills and ordered stages when reopening a track and preserves empty languages on resource edit', async () => {
    const trackWithDetails = {
      ...TRACKS[0],
      description: 'Build modern interfaces with components and state.',
      estimatedWeeks: 10,
      active: true,
      skills: [{ skillId: 'skill-1', order: 1, skill: { id: 'skill-1', name: 'React' } }],
      stages: [
        { id: 'stage-1', order: 1, title: 'Foundations', estimatedHours: 12 },
        { id: 'stage-2', order: 2, title: 'State & Routing', estimatedHours: 16 },
      ],
    };
    const emptyLangResource = {
      id: 'resource-empty-lang',
      name: 'Empty Language Resource',
      description: 'A resource saved with no extra language tags.',
      url: 'https://example.test/empty-lang',
      verificationEvidenceUrl: 'https://example.test/empty-lang-verify',
      type: 'ARTICLE',
      difficulty: 'BEGINNER',
      provider: 'Example',
      pricing: 'FREE',
      language: 'English',
      languages: [],
      families: [],
      resourceSkills: [{ skillId: 'skill-1' }],
    };

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/auth/me')) {
        return jsonResponse({
          user: { id: 'admin-1', name: 'Admin', email: 'admin@example.test', role: 'ADMIN' },
        });
      }
      if (url.endsWith('/tracks/skills')) {
        return jsonResponse({ skills: SKILLS });
      }
      if (url.split('?')[0].endsWith('/tracks')) {
        return jsonResponse({ tracks: [trackWithDetails] });
      }
      if (url.split('?')[0].endsWith('/resources')) {
        return jsonResponse({
          resources: [emptyLangResource],
          pagination: { page: 1, pageSize: 12, total: 1, pages: 1 },
        });
      }
      return jsonResponse({ error: { code: 'NOT_FOUND', message: `Unexpected GET ${url}` } }, 404);
    });

    const user = userEvent.setup();
    renderPage(<AdminPage />);

    await screen.findByRole('heading', { name: 'Keep the learning paths useful' });
    const tracksCard = screen.getByRole('heading', { name: 'Existing tracks' }).closest('section');
    await user.click(within(tracksCard).getByRole('button', { name: 'Edit' }));

    const editTrackCard = screen
      .getByRole('heading', { name: 'Edit technology track' })
      .closest('section');
    expect(within(editTrackCard).getByText('1. React')).toBeInTheDocument();
    expect(within(editTrackCard).getByText('Stage 1')).toBeInTheDocument();
    expect(within(editTrackCard).getByText('Foundations')).toBeInTheDocument();
    expect(within(editTrackCard).getByText('Stage 2')).toBeInTheDocument();
    expect(within(editTrackCard).getByText('State & Routing')).toBeInTheDocument();
    expect(within(editTrackCard).getByRole('link', { name: /view track page/i })).toHaveAttribute(
      'href',
      '/tracks/frontend-development',
    );

    await user.click(screen.getByRole('tab', { name: /resources/i }));
    const resourcesCard = screen
      .getByRole('heading', { name: 'Existing resources' })
      .closest('section');
    await user.click(within(resourcesCard).getByRole('button', { name: 'Edit' }));

    const editResourceCard = screen.getByRole('heading', { name: 'Edit resource' }).closest('section');
    expect(
      within(editResourceCard).getByRole('button', { name: /available languages/i }),
    ).toHaveTextContent('Choose languages');
    expect(
      within(editResourceCard).getByRole('button', { name: /learning areas/i }),
    ).toHaveTextContent('Choose learning areas');
    expect(
      within(editResourceCard).getByRole('button', { name: /related skills/i }),
    ).toHaveTextContent('1 skill selected');
  });
});
