import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../api/client.js';
import { clearToken, useAuthToken } from '../api/session.js';
import { useTheme } from '../app/providers.jsx';
import { BrandLogo } from '../components/ui/BrandLogo.jsx';
import { HomePageBackground } from '../components/home/HomeBackgrounds.jsx';
import { HelpChatWidget } from '../components/help/HelpChatWidget.jsx';

function navLinkClass({ isActive }) {
  return [
    'rounded-full px-3.5 py-1.5 text-sm font-medium transition-all duration-150 whitespace-nowrap',
    isActive
      ? 'bg-brand-soft text-brand font-semibold shadow-2xs ring-1 ring-brand-border/70'
      : 'text-ink-muted hover:bg-surface-subtle/90 hover:text-ink',
  ].join(' ');
}

function ThemeIcon({ theme }) {
  if (theme === 'light') {
    return (
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="h-3.5 w-3.5">
        <path
          d="M15.5 12.2A5.8 5.8 0 0 1 7.8 4.5a6.2 6.2 0 1 0 7.7 7.7Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="h-3.5 w-3.5">
      <circle cx="10" cy="10" r="3.2" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M10 2.5v1.8M10 15.7v1.8M4.7 4.7l1.3 1.3M14 14l1.3 1.3M2.5 10h1.8M15.7 10h1.8M4.7 15.3 6 14M14 6l1.3-1.3"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MenuIcon({ open }) {
  if (open) {
    return (
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="h-4 w-4">
        <path
          d="m5 5 10 10M15 5 5 15"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="h-4 w-4">
      <path
        d="M3.5 6h13M3.5 10h13M3.5 14h13"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function MainLayout({ children }) {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { theme, toggleTheme } = useTheme();
  const isHome = location.pathname === '/';
  const token = useAuthToken();
  const signedIn = Boolean(token);
  const session = useQuery({
    queryKey: ['me'],
    queryFn: () => apiClient.get('/auth/me'),
    enabled: signedIn,
    retry: false,
  });
  const isAdmin = session.data?.user?.role === 'ADMIN';

  const logout = async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      /* A stateless logout still clears the local session. */
    }
    clearToken();
    queryClient.clear();
    setOpen(false);
    // Clear the token before routing: protected pages redirect to /login when the
    // token disappears, so explicitly landing on /login avoids a race with that redirect.
    navigate('/login', { replace: true });
  };

  const closeNav = () => setOpen(false);

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip text-ink">
      {isHome && <HomePageBackground />}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-brand focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-brand-ink"
      >
        Skip to main content
      </a>

      <div className="sticky top-0 z-30 px-4 pt-3 sm:px-6">
        <header className="glass-nav relative mx-auto max-w-6xl rounded-2xl px-3.5 py-2 sm:px-5">
          <div className="flex items-center justify-between gap-3">
            <Link
              to="/"
              onClick={closeNav}
              aria-label="TechPath"
              className="group flex shrink-0 items-center rounded-xl px-1.5 py-0.5 transition-colors hover:bg-surface-subtle/60"
            >
              <BrandLogo
                decorative
                size="md"
                className="group-hover:scale-[1.03]"
              />
            </Link>

            <nav
              id="primary-navigation"
              aria-label="Primary navigation"
              className={`${
                open ? 'flex' : 'hidden'
              } absolute left-0 right-0 top-[calc(100%+10px)] z-20 flex-col gap-1 rounded-2xl border border-border-subtle bg-surface-elevated p-3 shadow-[var(--shadow-elevated)] lg:static lg:flex lg:flex-row lg:items-center lg:gap-1 lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none`}
            >
              <NavLink to="/" end className={navLinkClass} onClick={closeNav}>
                Home
              </NavLink>
              <NavLink to="/tracks" className={navLinkClass} onClick={closeNav}>
                Tracks
              </NavLink>
              <NavLink to="/resources" className={navLinkClass} onClick={closeNav}>
                Resources
              </NavLink>
              {signedIn ? (
                <>
                  <NavLink to="/assessment" className={navLinkClass} onClick={closeNav}>
                    Assessment
                  </NavLink>
                  <NavLink to="/dashboard" className={navLinkClass} onClick={closeNav}>
                    Dashboard
                  </NavLink>
                  <NavLink to="/progress" className={navLinkClass} onClick={closeNav}>
                    Progress
                  </NavLink>
                  <NavLink to="/profile" className={navLinkClass} onClick={closeNav}>
                    Profile
                  </NavLink>
                  {isAdmin && (
                    <NavLink to="/admin" className={navLinkClass} onClick={closeNav}>
                      Admin
                    </NavLink>
                  )}
                  <button
                    type="button"
                    onClick={logout}
                    className="cursor-pointer rounded-full px-3.5 py-1.5 text-left text-sm font-medium text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink"
                  >
                    Sign out
                  </button>
                </>
              ) : (
                <>
                  <NavLink to="/login" className={navLinkClass} onClick={closeNav}>
                    Sign in
                  </NavLink>
                  <Link
                    to="/register"
                    onClick={closeNav}
                    className="mt-1 inline-flex items-center justify-center rounded-full bg-brand px-4 py-1.5 text-sm font-semibold text-brand-ink shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:bg-brand-hover hover:shadow-sm lg:mt-0 lg:ml-2"
                  >
                    Get started
                  </Link>
                </>
              )}
            </nav>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border-subtle bg-surface-elevated/85 px-3 py-1.5 text-xs font-medium text-ink-muted shadow-2xs transition-all duration-150 hover:border-border-strong hover:bg-surface-subtle hover:text-ink"
              >
                <ThemeIcon theme={theme} />
                <span>{theme === 'light' ? 'Dark' : 'Light'}</span>
              </button>
              <button
                type="button"
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border-strong bg-surface-elevated/90 px-3 py-1.5 text-xs font-semibold text-ink shadow-2xs transition-colors hover:bg-surface-subtle lg:hidden"
                aria-expanded={open}
                aria-controls="primary-navigation"
                aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
                onClick={() => setOpen((prev) => !prev)}
              >
                <MenuIcon open={open} />
                <span>{open ? 'Close' : 'Menu'}</span>
              </button>
            </div>
          </div>
        </header>
      </div>

      <main id="main-content" className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        {children}
      </main>

      <footer className="relative z-10 border-t border-border-subtle bg-surface-elevated/75 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 pt-6 pb-20 text-xs text-ink-subtle sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:pb-6">
          <div className="flex items-center gap-3">
            <BrandLogo decorative size="sm" />
            <p className="text-ink-muted">
              Structured technology learning roadmaps &amp; verified resources.
            </p>
          </div>
          <p className="font-mono text-[11px] text-ink-subtle">
            Built for clear, measurable career progression
          </p>
        </div>
      </footer>

      <HelpChatWidget />
    </div>
  );
}
