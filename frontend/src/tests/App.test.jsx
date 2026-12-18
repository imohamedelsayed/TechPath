import { QueryClient } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../app/App.jsx';
import { AppProviders } from '../app/providers.jsx';
import { AppRoutes } from '../app/routes.jsx';

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
}

function mockHealthFetch({ liveOk = true, readyOk = true } = {}) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
    const url = String(input);
    if (url.endsWith('/health/live')) {
      return Promise.resolve(
        new Response(JSON.stringify({ status: liveOk ? 'ok' : 'down' }), {
          status: liveOk ? 200 : 503,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    }

    if (url.endsWith('/health/ready')) {
      return Promise.resolve(
        new Response(
          JSON.stringify(
            readyOk
              ? { status: 'ready', database: 'up' }
              : { error: { code: 'SERVICE_UNAVAILABLE', message: 'Database unavailable' } },
          ),
          {
            status: readyOk ? 200 : 503,
            headers: { 'Content-Type': 'application/json' },
          },
        ),
      );
    }

    return Promise.resolve(new Response('{}', { status: 404 }));
  });
}

describe('TechPath frontend app', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders the landing page with clear track discovery actions', async () => {
    const queryClient = createTestQueryClient();

    window.history.pushState({}, '', '/');
    render(<App queryClient={queryClient} />);

    expect(
      screen.getByRole('heading', {
        name: /a clearer path into tech starts with your next step/i,
      }),
    ).toBeInTheDocument();
    const brand = screen.getByRole('link', { name: 'TechPath' });
    const logo = brand.querySelector('img');
    expect(logo).toBeInTheDocument();
    expect(logo).toHaveAttribute('src', '/techpath-logo.png');
    expect(screen.queryByText('TP')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /explore technology tracks/i })).toHaveAttribute(
      'href',
      '/tracks',
    );
    expect(screen.getByText(/free and paid options clearly labelled/i)).toBeInTheDocument();
  });

  it('opens the public track discovery page', async () => {
    const queryClient = createTestQueryClient();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ tracks: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    render(
      <AppProviders queryClient={queryClient}>
        <MemoryRouter initialEntries={['/']}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );

    await userEvent.setup().click(screen.getByRole('link', { name: 'Tracks' }));
    expect(await screen.findByRole('heading', { name: 'Technology tracks' })).toBeInTheDocument();
  });

  it('renders tracks from the backend JSON envelope directly', async () => {
    window.localStorage.clear();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          tracks: [
            {
              id: 'track-1',
              slug: 'frontend-development',
              title: 'Frontend Development',
              category: 'Development',
              difficulty: 'BEGINNER',
              estimatedWeeks: 20,
              description: 'Build useful web interfaces.',
              skills: [],
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    const queryClient = createTestQueryClient();

    render(
      <AppProviders queryClient={queryClient}>
        <MemoryRouter initialEntries={['/tracks']}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );

    expect(
      await screen.findByRole('heading', { name: 'Frontend Development' }),
    ).toBeInTheDocument();
  });

  it('redirects protected pages to login when no token exists', async () => {
    window.localStorage.clear();
    const queryClient = createTestQueryClient();

    render(
      <AppProviders queryClient={queryClient}>
        <MemoryRouter initialEntries={['/dashboard']}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );

    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
  });

  it('persists a learner login token and loads the dashboard response contract', async () => {
    const learner = {
      id: 'learner-1',
      name: 'Test Learner',
      email: 'learner@example.test',
      role: 'LEARNER',
    };
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/auth/login')) {
        return new Response(JSON.stringify({ user: learner, token: 'learner-token' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.endsWith('/auth/me')) {
        return new Response(JSON.stringify({ user: learner }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.endsWith('/learning/dashboard')) {
        return new Response(
          JSON.stringify({
            roadmaps: [],
            statistics: {
              completedTopics: 0,
              activeTopics: 0,
              skillsTracked: 0,
              progressPercent: 0,
            },
            completedSkills: [],
            selfReportedSkills: [],
            recommendations: [],
            history: [],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.endsWith('/tracks')) {
        return new Response(JSON.stringify({ tracks: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.endsWith('/tracks/recommendations')) {
        return new Response(JSON.stringify({ recommendations: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ error: { message: 'Unexpected test request.' } }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    const queryClient = createTestQueryClient();
    const user = userEvent.setup();

    render(
      <AppProviders queryClient={queryClient}>
        <MemoryRouter initialEntries={['/login']}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );
    await user.type(screen.getByLabelText('Email'), 'learner@example.test');
    await user.type(screen.getByLabelText(/Password/), 'safe-test-password');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(
      await screen.findByRole('heading', { name: 'Good progress starts here' }),
    ).toBeInTheDocument();
    expect(globalThis.localStorage.getItem('techpath-token')).toBe('learner-token');
    const meRequest = fetchMock.mock.calls.find(([input]) => String(input).endsWith('/auth/me'));
    expect(new Headers(meRequest[1].headers).get('Authorization')).toBe('Bearer learner-token');
  });

  it('renders public resources, opens details modal, and toggles table view', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      const payload = url.includes('/resources')
        ? {
            resources: [
              {
                id: 'resource-1',
                name: 'Free guide',
                description: 'A free guide for practical learning.',
                url: 'https://example.test/guide',
                verificationEvidenceUrl: 'https://example.test/verify',
                type: 'DOCUMENTATION',
                difficulty: 'BEGINNER',
                pricing: 'FREE',
                language: 'English',
                languages: ['English'],
                provider: 'Example',
                resourceSkills: [],
                families: [],
              },
            ],
            pagination: { page: 1, pageSize: 12, total: 1, pages: 1 },
          }
        : { tracks: [] };
      return new Response(JSON.stringify(payload), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    const user = userEvent.setup();
    render(
      <AppProviders queryClient={createTestQueryClient()}>
        <MemoryRouter initialEntries={['/resources']}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );

    expect(await screen.findByRole('heading', { name: 'Free guide' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Inspect details' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /view access verification record/i })).toHaveAttribute(
      'href',
      'https://example.test/verify',
    );
    await user.click(screen.getByRole('button', { name: 'Close details' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Toggle list or table view' }));
    expect(screen.getByRole('table')).toBeInTheDocument();
  });

  it('loads the admin catalog and sends track and resource edits to their real API routes', async () => {
    window.localStorage.setItem('techpath-token', 'admin-token');
    const track = {
      id: 'track-1',
      slug: 'test-track',
      title: 'Test Track',
      category: 'Development',
      description: 'An existing test track description.',
      difficulty: 'BEGINNER',
      estimatedWeeks: 8,
      active: true,
      skills: [],
      stages: [],
    };
    const resource = {
      id: 'resource-1',
      name: 'Test Resource',
      description: 'An existing free resource description.',
      url: 'https://example.test/resource',
      verificationEvidenceUrl: 'https://example.test/free',
      type: 'DOCUMENTATION',
      difficulty: 'BEGINNER',
      resourceSkills: [{ skillId: 'skill-1' }],
    };
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, options = {}) => {
      const url = String(input);
      const method = options.method || 'GET';
      if (url.endsWith('/auth/me')) {
        return new Response(
          JSON.stringify({
            user: { id: 'admin-1', name: 'Admin', email: 'admin@example.test', role: 'ADMIN' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.endsWith('/tracks/skills')) {
        return new Response(
          JSON.stringify({
            skills: [{ id: 'skill-1', name: 'JavaScript', description: 'Language basics.' }],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.split('?')[0].endsWith('/tracks')) {
        return new Response(JSON.stringify({ tracks: [track] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.split('?')[0].endsWith('/resources') && method === 'GET') {
        return new Response(JSON.stringify({ resources: [resource] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.endsWith('/tracks/track-1') && method === 'PATCH') {
        return new Response(JSON.stringify({ track: { ...track, title: 'Updated Track' } }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.endsWith('/resources/resource-1') && method === 'PATCH') {
        return new Response(
          JSON.stringify({ resource: { ...resource, name: 'Updated Resource' } }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response(
        JSON.stringify({ error: { code: 'NOT_FOUND', message: 'Unexpected test request.' } }),
        { status: 404, headers: { 'Content-Type': 'application/json' } },
      );
    });
    const user = userEvent.setup();
    render(
      <AppProviders queryClient={createTestQueryClient()}>
        <MemoryRouter initialEntries={['/admin']}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );

    expect(
      await screen.findByRole('heading', { name: 'Keep the learning paths useful' }),
    ).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: 'Edit' })[0]);
    await user.clear(screen.getByLabelText('Title'));
    await user.type(screen.getByLabelText('Title'), 'Updated Track');
    await user.click(screen.getByRole('button', { name: 'Save track' }));
    await waitFor(() =>
      expect(
        fetchMock.mock.calls.some(
          ([url, options]) => String(url).endsWith('/tracks/track-1') && options.method === 'PATCH',
        ),
      ).toBe(true),
    );

    await user.click(screen.getAllByRole('button', { name: 'Edit' })[1]);
    await user.clear(screen.getByLabelText('Resource name'));
    await user.type(screen.getByLabelText('Resource name'), 'Updated Resource');
    await user.click(screen.getByRole('button', { name: 'Save resource' }));
    await waitFor(() =>
      expect(
        fetchMock.mock.calls.some(
          ([url, options]) =>
            String(url).endsWith('/resources/resource-1') && options.method === 'PATCH',
        ),
      ).toBe(true),
    );
  });

  it('toggles light and dark theme while remaining strictly English-only LTR', async () => {
    window.localStorage.clear();
    const user = userEvent.setup();

    render(
      <AppProviders queryClient={createTestQueryClient()}>
        <MemoryRouter initialEntries={['/']}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );

    expect(document.documentElement.lang).toBe('en');
    expect(document.documentElement.dir).toBe('ltr');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(screen.queryByRole('button', { name: /arabic/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /switch to dark theme/i }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.documentElement.style.colorScheme).toBe('dark');
    expect(window.localStorage.getItem('techpath-theme')).toBe('dark');

    await user.click(screen.getByRole('button', { name: /switch to light theme/i }));
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(document.documentElement.style.colorScheme).toBe('light');
    expect(window.localStorage.getItem('techpath-theme')).toBe('light');
  });

  it('restores a saved dark theme when the application mounts', async () => {
    window.localStorage.setItem('techpath-theme', 'dark');

    render(
      <AppProviders queryClient={createTestQueryClient()}>
        <MemoryRouter initialEntries={['/']}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.documentElement.style.colorScheme).toBe('dark');
    expect(window.localStorage.getItem('techpath-theme')).toBe('dark');
    expect(screen.getByRole('button', { name: /switch to light theme/i })).toBeInTheDocument();
  });

  it('renders the 404 fallback page for unknown routes and navigates back home', async () => {
    mockHealthFetch();
    const user = userEvent.setup();
    const queryClient = createTestQueryClient();

    render(
      <AppProviders queryClient={queryClient}>
        <MemoryRouter initialEntries={['/nonexistent-route']}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );

    expect(screen.getByRole('heading', { name: /page not found/i })).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: /return to techpath overview/i }));

    expect(
      screen.getByRole('heading', {
        name: /a clearer path into tech starts with your next step/i,
      }),
    ).toBeInTheDocument();
  });

  it('preserves existing skill order and avoids order collisions when re-attaching skills in admin', async () => {
    window.localStorage.setItem('techpath-token', 'admin-token');
    const track = {
      id: 'track-1',
      slug: 'test-track',
      title: 'Test Track',
      category: 'Development',
      description: 'An existing test track description.',
      difficulty: 'BEGINNER',
      estimatedWeeks: 8,
      active: true,
      skills: [
        { skillId: 'skill-1', order: 2 },
        { skillId: 'skill-2', order: 3 },
      ],
      stages: [],
    };
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, options = {}) => {
      const url = String(input);
      const method = options.method || 'GET';
      if (url.endsWith('/auth/me')) {
        return new Response(
          JSON.stringify({ user: { id: 'admin-1', name: 'Admin', email: 'admin@example.test', role: 'ADMIN' } }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.endsWith('/tracks/skills')) {
        return new Response(
          JSON.stringify({
            skills: [
              { id: 'skill-1', name: 'Skill One', description: 'First' },
              { id: 'skill-2', name: 'Skill Two', description: 'Second' },
              { id: 'skill-3', name: 'Skill Three', description: 'Third' },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.split('?')[0].endsWith('/tracks')) {
        return new Response(JSON.stringify({ tracks: [track] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.split('?')[0].endsWith('/resources')) {
        return new Response(JSON.stringify({ resources: [], pagination: { page: 1, pageSize: 12, total: 0, pages: 1 } }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.endsWith('/tracks/track-1/skills') && method === 'POST') {
        return new Response(JSON.stringify({ trackSkill: JSON.parse(options.body) }), {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response('{}', { status: 404, headers: { 'Content-Type': 'application/json' } });
    });

    const user = userEvent.setup();
    render(
      <AppProviders queryClient={createTestQueryClient()}>
        <MemoryRouter initialEntries={['/admin']}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );

    expect(await screen.findByRole('heading', { name: 'Keep the learning paths useful' })).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: /skills & stages/i }));

    await user.selectOptions(screen.getByLabelText('Choose track'), 'track-1');
    await user.selectOptions(screen.getByLabelText('Choose skill'), 'skill-1');
    await user.click(screen.getByRole('button', { name: 'Attach skill' }));

    await waitFor(() => {
      const call = fetchMock.mock.calls.find(([u, o]) => String(u).endsWith('/tracks/track-1/skills') && o?.method === 'POST');
      expect(call).toBeTruthy();
      expect(JSON.parse(call[1].body)).toEqual({ skillId: 'skill-1', order: 2 });
    });

    await user.selectOptions(screen.getByLabelText('Choose skill'), 'skill-3');
    await user.click(screen.getByRole('button', { name: 'Attach skill' }));

    await waitFor(() => {
      const calls = fetchMock.mock.calls.filter(([u, o]) => String(u).endsWith('/tracks/track-1/skills') && o?.method === 'POST');
      expect(calls).toHaveLength(2);
      expect(JSON.parse(calls[1][1].body)).toEqual({ skillId: 'skill-3', order: 4 });
    });
  });

  it('preserves all track categories in the filter dropdown when filtering by category', async () => {
    window.localStorage.clear();
    const allTracks = [
      { id: 't1', slug: 'front-beg', title: 'Frontend', category: 'Development', difficulty: 'BEGINNER', estimatedWeeks: 8, description: 'Web UI', skills: [] },
      { id: 't2', slug: 'sec-beg', title: 'Security', category: 'Security', difficulty: 'BEGINNER', estimatedWeeks: 10, description: 'Sec ops', skills: [] },
    ];
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('category=Security')) {
        return new Response(JSON.stringify({ tracks: [allTracks[1]] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      return new Response(JSON.stringify({ tracks: allTracks }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    });
    const user = userEvent.setup();
    render(
      <AppProviders queryClient={createTestQueryClient()}>
        <MemoryRouter initialEntries={['/tracks']}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );

    expect(await screen.findByRole('heading', { name: 'Frontend' })).toBeInTheDocument();
    const select = screen.getByLabelText('Filter by category');
    await user.selectOptions(select, 'Security');
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Frontend' })).not.toBeInTheDocument());
    expect(screen.getByRole('heading', { name: 'Security' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Development' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Security' })).toBeInTheDocument();
  });

  it('allows administrators to delete tracks and resources from the admin catalog', async () => {
    window.localStorage.setItem('techpath-token', 'admin-token');
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    let tracksState = [
      { id: 'track-1', slug: 'test-track', title: 'Test Track', category: 'Development', description: 'Track to delete.', difficulty: 'BEGINNER', estimatedWeeks: 8, active: true, skills: [], stages: [] },
    ];
    let resourcesState = [
      { id: 'resource-1', name: 'Test Resource', description: 'Resource to delete.', url: 'https://example.test/r', verificationEvidenceUrl: 'https://example.test/e', type: 'DOCUMENTATION', difficulty: 'BEGINNER', pricing: 'FREE', verificationStatus: 'VERIFIED_FREE', resourceSkills: [{ skillId: 'skill-1' }], families: [] },
    ];
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, options = {}) => {
      const url = String(input);
      const method = options.method || 'GET';
      const path = url.split('?')[0];
      if (path.endsWith('/auth/me')) {
        return new Response(JSON.stringify({ user: { id: 'admin-1', name: 'Admin', email: 'admin@example.test', role: 'ADMIN' } }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      if (path.endsWith('/tracks/skills')) {
        return new Response(JSON.stringify({ skills: [{ id: 'skill-1', name: 'JavaScript', description: 'JS' }] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      if (path.endsWith('/tracks') && method === 'GET') {
        return new Response(JSON.stringify({ tracks: tracksState }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      if (path.endsWith('/resources') && method === 'GET') {
        return new Response(JSON.stringify({ resources: resourcesState, pagination: { page: 1, pageSize: 12, total: resourcesState.length, pages: 1 } }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      if (path.endsWith('/tracks/track-1') && method === 'DELETE') {
        tracksState = [];
        return new Response(null, { status: 204 });
      }
      if (path.endsWith('/resources/resource-1') && method === 'DELETE') {
        resourcesState = [];
        return new Response(null, { status: 204 });
      }
      return new Response('{}', { status: 404, headers: { 'Content-Type': 'application/json' } });
    });

    const user = userEvent.setup();
    render(
      <AppProviders queryClient={createTestQueryClient()}>
        <MemoryRouter initialEntries={['/admin']}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );

    expect(await screen.findByRole('heading', { name: 'Keep the learning paths useful' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Delete Test Track' }));
    await waitFor(() =>
      expect(fetchMock.mock.calls.some(([u, o]) => String(u).endsWith('/tracks/track-1') && o?.method === 'DELETE')).toBe(true),
    );
    expect(await screen.findByText('Track deleted.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Delete Test Resource' }));
    await waitFor(() =>
      expect(fetchMock.mock.calls.some(([u, o]) => String(u).endsWith('/resources/resource-1') && o?.method === 'DELETE')).toBe(true),
    );
    expect(await screen.findByText('Resource deleted.')).toBeInTheDocument();
  });
});
