import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../api/client.js';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { MultiSelect } from '../components/ui/MultiSelect.jsx';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import {
  ErrorState,
  LoadingState,
  MutationError,
  inputFieldClass,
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

export function ProfilePage() {
  const qc = useQueryClient();
  const { data, error, isLoading, refetch } = useQuery({
    queryKey: ['me'],
    queryFn: () => apiClient.get('/auth/me'),
  });
  const tracksQuery = useQuery({
    queryKey: ['tracks', undefined],
    queryFn: () => apiClient.get('/tracks'),
  });

  const [message, setMessage] = useState('');
  const [level, setLevel] = useState('BEGINNER');
  const [hours, setHours] = useState(5);
  const [interests, setInterests] = useState('');
  const [goal, setGoal] = useState('');
  const [careerGoal, setCareerGoal] = useState('');
  const [background, setBackground] = useState('');
  const [language, setLanguage] = useState('English');
  const [resourceTypes, setResourceTypes] = useState([]);
  const [pricing, setPricing] = useState(['FREE']);
  const [selectedTracks, setSelectedTracks] = useState([]);

  const [accountName, setAccountName] = useState('');
  const [accountEmail, setAccountEmail] = useState('');
  const [accountMessage, setAccountMessage] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordError, setPasswordError] = useState('');

  useEffect(() => {
    if (data?.user) {
      const pref = data.user.preferences || {};
      setLevel(pref.experienceLevel || 'BEGINNER');
      setHours(pref.weeklyHours || 5);
      setInterests((pref.interests || []).join(', '));
      setGoal(pref.goalNote || '');
      setCareerGoal(pref.careerGoal || '');
      setBackground(pref.background || '');
      setLanguage(pref.preferredLanguage || 'English');
      setResourceTypes(pref.preferredResourceTypes || []);
      setPricing(pref.preferredPricing?.length ? pref.preferredPricing : ['FREE']);
      setSelectedTracks((pref.tracks || []).map((item) => item.trackId || item.track?.id).filter(Boolean));
      setAccountName(data.user.name || '');
      setAccountEmail(data.user.email || '');
    }
  }, [
    data?.user?.id,
    data?.user?.name,
    data?.user?.email,
    data?.user?.preferences?.updatedAt,
  ]);

  const save = useMutation({
    mutationFn: (body) => apiClient.patch('/auth/preferences', body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['me'] });
      qc.invalidateQueries({ queryKey: ['recommendations'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      setMessage('Preferences saved.');
    },
  });

  const updateAccount = useMutation({
    mutationFn: (body) => apiClient.patch('/auth/profile', body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['me'] });
      setAccountMessage('Account details updated.');
    },
  });

  const changePassword = useMutation({
    mutationFn: (body) => apiClient.patch('/auth/password', body),
    onSuccess: () => {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordMessage('Password updated.');
    },
  });

  const toggle = (list, setter, value) =>
    setter(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);

  if (isLoading) return <LoadingState label="Loading profile…" />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  const trackItems = tracksQuery.data?.tracks || [];
  const trackOptions = trackItems.map((item) => ({
    value: item.id,
    label: item.title,
    description: [item.family?.title, item.difficulty?.toLowerCase(), item.category]
      .filter(Boolean)
      .join(' · '),
    keywords: `${item.slug || ''} ${item.family?.slug || ''}`,
  }));

  return (
    <div className="animate-fade-up">
      <PageHeader
        grid
        eyebrow="Account"
        title="Your profile and learning preferences"
        text="Share your goals, background, weekly time, language, and preferred resource formats. Placement assessments measure knowledge separately from self-reported experience."
      />

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-4">
          <div>
            <p className="text-base font-bold text-ink">{data.user.name}</p>
            <p className="font-mono text-xs text-ink-muted">{data.user.email}</p>
          </div>
          <Link to="/assessment" className="text-sm font-semibold text-brand hover:underline">
            Start a knowledge assessment →
          </Link>
        </div>

        <form
          className="mt-6 grid gap-5 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            setMessage('');
            save.mutate({
              experienceLevel: level,
              weeklyHours: Number(hours),
              interests: interests
                .split(',')
                .map((x) => x.trim())
                .filter(Boolean),
              goalNote: goal || null,
              careerGoal: careerGoal || null,
              background: background || null,
              preferredLanguage: language,
              preferredResourceTypes: resourceTypes,
              preferredPricing: pricing,
              selectedTrackIds: selectedTracks,
            });
          }}
        >
          <label className="text-sm font-medium text-ink">
            Self-reported experience
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className={inputFieldClass}
            >
              {['BEGINNER', 'INTERMEDIATE', 'ADVANCED'].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>

          <label className="text-sm font-medium text-ink">
            Hours per week
            <input
              type="number"
              min="1"
              max="60"
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              className={inputFieldClass}
            />
          </label>

          <label className="text-sm font-medium text-ink">
            Preferred language
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className={inputFieldClass}
            >
              <option>English</option>
              <option>Arabic</option>
            </select>
          </label>

          <label className="text-sm font-medium text-ink">
            Career goal
            <input
              maxLength="160"
              placeholder="For example, junior data analyst"
              value={careerGoal}
              onChange={(e) => setCareerGoal(e.target.value)}
              className={inputFieldClass}
            />
          </label>

          <label className="text-sm font-medium text-ink sm:col-span-2">
            Prior study and practical experience
            <textarea
              maxLength="1000"
              placeholder="Courses, projects, tools used, and topics you have worked with"
              value={background}
              onChange={(e) => setBackground(e.target.value)}
              className={inputFieldClass}
              rows="3"
            />
          </label>

          <label className="text-sm font-medium text-ink sm:col-span-2">
            Interests (comma separated)
            <input
              placeholder="JavaScript, design, cloud"
              value={interests}
              onChange={(e) => setInterests(e.target.value)}
              className={inputFieldClass}
            />
          </label>

          <label className="text-sm font-medium text-ink sm:col-span-2">
            Learning goal
            <textarea
              maxLength="500"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              className={inputFieldClass}
              rows="3"
            />
          </label>

          <fieldset className="sm:col-span-2">
            <legend className="text-sm font-medium text-ink">Preferred resource formats</legend>
            <div className="mt-2.5 flex flex-wrap gap-3">
              {RESOURCE_TYPES.map((type) => (
                <label
                  key={type}
                  className="flex cursor-pointer items-center gap-2 rounded-full border border-border-subtle bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-ink"
                >
                  <input
                    type="checkbox"
                    checked={resourceTypes.includes(type)}
                    onChange={() => toggle(resourceTypes, setResourceTypes, type)}
                    className="accent-[var(--brand-primary)]"
                  />
                  <span>{type.toLowerCase().replaceAll('_', ' ')}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="sm:col-span-2">
            <legend className="text-sm font-medium text-ink">Preferred pricing</legend>
            <div className="mt-2.5 flex flex-wrap gap-3">
              {['FREE', 'FREEMIUM', 'PAID'].map((item) => (
                <label
                  key={item}
                  className="flex cursor-pointer items-center gap-2 rounded-full border border-border-subtle bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-ink"
                >
                  <input
                    type="checkbox"
                    checked={pricing.includes(item)}
                    onChange={() => toggle(pricing, setPricing, item)}
                    className="accent-[var(--brand-primary)]"
                  />
                  <span>{item.toLowerCase()}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <MultiSelect
            label="Selected learning tracks"
            options={trackOptions}
            selected={selectedTracks}
            onChange={setSelectedTracks}
            placeholder="Choose learning tracks"
            searchPlaceholder="Search tracks by title, category, or level…"
            searchAriaLabel="Search learning tracks"
            loading={tracksQuery.isPending || (tracksQuery.isFetching && !tracksQuery.data)}
            loadingMessage="Loading tracks…"
            error={tracksQuery.isError && !tracksQuery.data ? tracksQuery.error : null}
            onRetry={() => tracksQuery.refetch()}
            emptyMessage="No tracks are available yet."
            noResultsMessage="No tracks match your search."
            itemLabel="track"
            hint="Prioritise specific tracks in your recommendations. Click a track to select or deselect it."
            className="block sm:col-span-2"
          />

          <div className="flex flex-wrap items-center gap-4 border-t border-border-subtle pt-4 sm:col-span-2">
            <Button type="submit" disabled={save.isPending}>
              Save preferences
            </Button>
            {message && (
              <span role="status" className="text-sm font-medium text-status-ok">
                {message}
              </span>
            )}
            <MutationError mutation={save} />
          </div>
        </form>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="text-lg font-bold text-ink">Account details</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Update the name and email address used to sign in to TechPath.
          </p>
          <form
            className="mt-4 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              setAccountMessage('');
              updateAccount.mutate({ name: accountName, email: accountEmail });
            }}
          >
            <label className="block text-sm font-medium text-ink">
              Account name
              <input
                required
                minLength="2"
                maxLength="80"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                className={inputFieldClass}
              />
            </label>
            <label className="block text-sm font-medium text-ink">
              Account email
              <input
                required
                type="email"
                maxLength="254"
                value={accountEmail}
                onChange={(e) => setAccountEmail(e.target.value)}
                className={inputFieldClass}
              />
            </label>
            <div className="flex flex-wrap items-center gap-4 border-t border-border-subtle pt-4">
              <Button type="submit" disabled={updateAccount.isPending}>
                {updateAccount.isPending ? 'Saving…' : 'Save account details'}
              </Button>
              {accountMessage && (
                <span role="status" className="text-sm font-medium text-status-ok">
                  {accountMessage}
                </span>
              )}
            </div>
            <MutationError mutation={updateAccount} />
          </form>
        </Card>

        <Card>
          <h2 className="text-lg font-bold text-ink">Change password</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Use at least 10 characters. You will stay signed in on this device.
          </p>
          <form
            className="mt-4 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              setPasswordMessage('');
              setPasswordError('');
              if (newPassword.length < 10) {
                setPasswordError('New password must be at least 10 characters.');
                return;
              }
              if (newPassword !== confirmPassword) {
                setPasswordError('The new password confirmation does not match.');
                return;
              }
              changePassword.mutate({ currentPassword, newPassword });
            }}
          >
            <label className="block text-sm font-medium text-ink">
              Current password
              <input
                required
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className={inputFieldClass}
              />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-ink">
                New password
                <input
                  required
                  type="password"
                  autoComplete="new-password"
                  minLength="10"
                  maxLength="72"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={inputFieldClass}
                />
              </label>
              <label className="block text-sm font-medium text-ink">
                Confirm new password
                <input
                  required
                  type="password"
                  autoComplete="new-password"
                  minLength="10"
                  maxLength="72"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={inputFieldClass}
                />
              </label>
            </div>
            {(passwordError || changePassword.isError) && (
              <p
                role="alert"
                className="rounded-[var(--radius-md)] border border-status-error-border bg-status-error-bg px-3.5 py-2.5 text-sm text-status-error"
              >
                {passwordError || changePassword.error?.message || 'The password could not be updated.'}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-4 border-t border-border-subtle pt-4">
              <Button type="submit" disabled={changePassword.isPending}>
                {changePassword.isPending ? 'Updating…' : 'Update password'}
              </Button>
              {passwordMessage && (
                <span role="status" className="text-sm font-medium text-status-ok">
                  {passwordMessage}
                </span>
              )}
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
