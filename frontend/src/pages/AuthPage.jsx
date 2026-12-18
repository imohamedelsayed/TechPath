import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../api/client.js';
import { setToken } from '../api/session.js';
import { BrandLogo } from '../components/ui/BrandLogo.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { errorText, inputFieldClass } from '../components/ui/States.jsx';

export function AuthPage({ mode = 'login' }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const nav = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const register = mode === 'register';

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const result = await apiClient.post(`/auth/${register ? 'register' : 'login'}`, {
        ...(register ? { name } : {}),
        email,
        password,
      });
      if (!result?.token || !result?.user) {
        throw new Error('The server returned an incomplete sign-in response.');
      }
      // Drop any cached data from a previous session before switching accounts.
      queryClient.clear();
      setToken(result.token);
      nav(
        register
          ? '/onboarding'
          : result.user.role === 'ADMIN'
            ? '/admin'
            : location.state?.from?.pathname || '/dashboard',
        { replace: true },
      );
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="animate-fade-up mx-auto grid max-w-4xl gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
      <Card variant="glass" className="relative hidden overflow-hidden p-7 lg:block">
        <div
          aria-hidden="true"
          className="bg-dot-grid grid-fade-mask pointer-events-none absolute inset-0 opacity-75"
        />
        <div className="relative">
          <BrandLogo decorative size="lg" className="mb-5" />
          <p className="text-xs font-semibold tracking-[0.16em] text-brand uppercase">
            Your next chapter
          </p>
          <h2 className="mt-2 text-2xl font-bold text-ink">
            Structured learning without the guesswork.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">
            A free TechPath account saves your placement results, personalized roadmaps, and topic
            progress across sessions.
          </p>
          <ul className="mt-6 space-y-3 border-t border-border-subtle pt-5 text-sm text-ink-muted">
            <li className="flex items-center gap-2.5">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />
              Adaptive per-skill knowledge placement
            </li>
            <li className="flex items-center gap-2.5">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />
              Dependency-ordered roadmaps at your pace
            </li>
            <li className="flex items-center gap-2.5">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />
              Transparent, explainable track recommendations
            </li>
          </ul>
        </div>
      </Card>

      <Card className="p-7 sm:p-8">
        <p className="text-xs font-semibold tracking-[0.16em] text-brand uppercase">
          {register ? 'Create account' : 'Account access'}
        </p>
        <h1 className="mt-2 text-3xl font-bold text-ink">
          {register ? 'Create your account' : 'Welcome back'}
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          Save your roadmap, pick up where you left off, and make steady progress.
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          {register && (
            <label className="block text-sm font-medium text-ink">
              Name
              <input
                required
                minLength="2"
                maxLength="80"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputFieldClass}
              />
            </label>
          )}
          <label className="block text-sm font-medium text-ink">
            Email
            <input
              required
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputFieldClass}
            />
          </label>
          <label className="block text-sm font-medium text-ink">
            Password
            <input
              required
              minLength="10"
              maxLength="72"
              type="password"
              autoComplete={register ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputFieldClass}
            />
            <span className="mt-1.5 block text-xs text-ink-subtle">At least 10 characters</span>
          </label>

          {error && (
            <p
              role="alert"
              className="rounded-[var(--radius-md)] border border-status-error-border bg-status-error-bg px-3.5 py-2.5 text-sm text-status-error"
            >
              {error}
            </p>
          )}

          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting
              ? register
                ? 'Creating account…'
                : 'Signing in…'
              : register
                ? 'Create free account'
                : 'Sign in'}
          </Button>
        </form>

        <p className="mt-5 border-t border-border-subtle pt-4 text-sm text-ink-muted">
          {register ? 'Already have an account?' : 'New to TechPath?'}{' '}
          <Link className="font-semibold text-brand hover:underline" to={register ? '/login' : '/register'}>
            {register ? 'Sign in' : 'Create an account'}
          </Link>
        </p>
      </Card>
    </div>
  );
}
