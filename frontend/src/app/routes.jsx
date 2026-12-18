import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../api/client.js';
import { clearToken, useAuthToken } from '../api/session.js';
import { MainLayout } from '../layouts/MainLayout.jsx';
import { HomePage } from '../pages/HomePage.jsx';
import { NotFoundPage } from '../pages/NotFoundPage.jsx';
import { AssessmentPage } from '../pages/AssessmentPage.jsx';
import { AdminPage } from '../pages/AdminPage.jsx';
import { AuthPage } from '../pages/AuthPage.jsx';
import { DashboardPage } from '../pages/DashboardPage.jsx';
import { ProfilePage } from '../pages/ProfilePage.jsx';
import { ProgressPage } from '../pages/ProgressPage.jsx';
import { ResourcesPage } from '../pages/ResourcesPage.jsx';
import { RoadmapPage } from '../pages/RoadmapPage.jsx';
import { TrackDetailPage, TracksPage } from '../pages/TracksPage.jsx';

function Protected({ children, admin = false }) {
  const location = useLocation();
  const queryClient = useQueryClient();
  const token = useAuthToken();
  const session = useQuery({ queryKey: ['me'], queryFn: () => apiClient.get('/auth/me'), enabled: Boolean(token), retry: false });
  useEffect(() => {
    if (session.error?.status === 401) {
      clearToken();
      queryClient.clear();
    }
  }, [session.error, queryClient]);
  if (!token || session.error?.status === 401) return <Navigate to="/login" state={{ from: location }} replace />;
  if (session.isPending) return <p role="status" className="py-10 text-center text-ink-muted">Checking your session…</p>;
  if (session.isError) {
    const message = session.error?.isNetworkError
      ? 'We could not reach the server. Check that TechPath is running, then try again.'
      : session.error?.isTimeout
        ? 'The session check took too long. Please try again.'
        : session.error?.name === 'ApiError'
          ? session.error.message
          : 'Unable to verify your session. Please try again.';
    return <div className="mx-auto max-w-xl"><p className="mb-3 text-sm text-status-error">{message}</p><button className="rounded-lg border border-border-strong bg-surface-elevated px-4 py-2 text-sm text-ink hover:bg-surface-subtle" onClick={() => session.refetch()}>Try again</button></div>;
  }
  if (admin && session.data?.user?.role !== 'ADMIN') return <Navigate to="/dashboard" replace />;
  return children;
}

export function AppRoutes() {
  return (
    <MainLayout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/tracks" element={<TracksPage />} />
        <Route path="/tracks/:slug" element={<TrackDetailPage />} />
        <Route path="/resources" element={<ResourcesPage />} />
        <Route path="/login" element={<AuthPage />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route path="/dashboard" element={<Protected><DashboardPage /></Protected>} />
        <Route path="/profile" element={<Protected><ProfilePage /></Protected>} />
        <Route path="/onboarding" element={<Protected><AssessmentPage /></Protected>} />
        <Route path="/assessment" element={<Protected><AssessmentPage /></Protected>} />
        <Route path="/progress" element={<Protected><ProgressPage /></Protected>} />
        <Route path="/admin" element={<Protected admin><AdminPage /></Protected>} />
        <Route path="/roadmaps/:id" element={<Protected><RoadmapPage /></Protected>} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </MainLayout>
  );
}
