import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../api/client.js';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { ErrorState, LoadingState, errorText, inputFieldClass } from '../components/ui/States.jsx';

export function AssessmentPage() {
  const queryClient = useQueryClient();
  const [familySlug, setFamilySlug] = useState('');
  const [session, setSession] = useState(null);
  const [optionId, setOptionId] = useState('');
  const [feedback, setFeedback] = useState(null);

  const families = useQuery({
    queryKey: ['assessment-families'],
    queryFn: () => apiClient.get('/assessments/families'),
  });
  const history = useQuery({
    queryKey: ['assessment-history'],
    queryFn: () => apiClient.get('/assessments/history'),
  });

  const start = useMutation({
    mutationFn: (slug) => apiClient.post(`/assessments/${slug}/start`, {}),
    onSuccess: (result) => {
      setSession({ attempt: result.attempt, question: result.question, result: null });
      setOptionId('');
      setFeedback(null);
      queryClient.invalidateQueries({ queryKey: ['assessment-history'] });
    },
  });

  const answer = useMutation({
    mutationFn: (payload) =>
      apiClient.post(`/assessments/attempts/${session.attempt.id}/answer`, payload),
    onSuccess: (result) => {
      setFeedback(result.answer);
      setOptionId('');
      setSession({
        attempt: result.attempt,
        question: result.question,
        result: result.result || null,
      });
      if (result.finished) {
        queryClient.invalidateQueries({ queryKey: ['assessment-history'] });
        queryClient.invalidateQueries({ queryKey: ['recommendations'] });
        queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      }
    },
  });

  const retry = () => Promise.all([families.refetch(), history.refetch()]);
  if (families.isPending || history.isPending) {
    return <LoadingState label="Loading your assessments…" />;
  }
  const error = families.error || history.error;
  if (error) {
    return (
      <ErrorState
        error={error}
        onRetry={retry}
        title="We could not load the assessment"
      />
    );
  }

  const selectedFamily = families.data.families.find((family) => family.slug === familySlug);
  const activeAttempts = history.data.attempts.filter(
    (attempt) => attempt.status === 'IN_PROGRESS',
  );
  const completedAttempts = history.data.attempts.filter(
    (attempt) => attempt.status === 'COMPLETED',
  );

  return (
    <div className="animate-fade-up">
      <PageHeader
        grid
        eyebrow="Knowledge placement"
        title="Find a sensible starting point"
        text="Answer adaptive questions for one learning area. Results, question versions, weak topics, and retakes are saved to your account."
        action={
          <Link to="/profile" className="text-sm font-semibold text-brand hover:underline">
            Edit goals and preferences →
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <section className="space-y-5">
          <Card>
            <label className="block text-sm font-medium text-ink">
              Learning area
              <select
                aria-label="Assessment learning area"
                value={familySlug}
                onChange={(event) => setFamilySlug(event.target.value)}
                disabled={Boolean(session?.question)}
                className={inputFieldClass}
              >
                <option value="">Choose a learning area</option>
                {families.data.families.map((family) => (
                  <option key={family.slug} value={family.slug}>
                    {family.title}
                  </option>
                ))}
              </select>
            </label>

            {!session?.question && !session?.result && (
              <>
                <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                  The assessment samples basic, intermediate, and advanced topics. Your background,
                  time, language, and goals are set in your profile.
                </p>
                <Button
                  className="mt-4"
                  disabled={!familySlug || start.isPending}
                  onClick={() => start.mutate(familySlug)}
                >
                  {start.isPending ? 'Starting…' : 'Start assessment'}
                </Button>
              </>
            )}

            {start.isError && (
              <p
                role="alert"
                className="mt-3 rounded-[var(--radius-md)] border border-status-error-border bg-status-error-bg p-3 text-sm text-status-error"
              >
                {errorText(start.error)}
              </p>
            )}
          </Card>

          {session?.question && (
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
                <span className="font-mono text-xs font-semibold text-brand">
                  Question {session.attempt.answerCount + 1}
                </span>
                <div className="flex items-center gap-2">
                  <Badge variant="neutral">{session.question.difficulty.toLowerCase()}</Badge>
                  <Badge variant="brand">
                    {session.question.skill?.name || selectedFamily?.title}
                  </Badge>
                </div>
              </div>

              <h2 className="mt-5 text-xl font-bold text-ink">{session.question.prompt}</h2>

              <fieldset className="mt-5 space-y-2.5">
                <legend className="sr-only">Choose an answer</legend>
                {session.question.options.map((option, index) => {
                  const selected = optionId === option.id;
                  return (
                    <label
                      key={option.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-[var(--radius-md)] border p-3.5 text-sm transition-all ${
                        selected
                          ? 'border-brand bg-brand-soft text-ink shadow-2xs'
                          : 'border-border-subtle bg-surface hover:border-border-strong hover:bg-surface-subtle'
                      }`}
                    >
                      <input
                        type="radio"
                        name="assessment-answer"
                        value={option.id}
                        checked={selected}
                        onChange={() => setOptionId(option.id)}
                        className="mt-0.5 accent-[var(--brand-primary)]"
                      />
                      <span className="font-mono text-xs text-ink-subtle">
                        {String.fromCharCode(65 + index)}.
                      </span>
                      <span className="flex-1 leading-relaxed">{option.text}</span>
                    </label>
                  );
                })}
              </fieldset>

              {feedback && (
                <p
                  role="status"
                  className={`mt-4 rounded-[var(--radius-md)] border p-3 text-sm ${
                    feedback.isCorrect
                      ? 'border-status-ok-border bg-status-ok-bg text-status-ok'
                      : 'border-status-warn-border bg-status-warn-bg text-status-warn'
                  }`}
                >
                  {feedback.isCorrect
                    ? 'Correct. The next question adapts to your answer.'
                    : 'That answer was not correct. The next question adjusts to your current evidence.'}
                </p>
              )}

              <div className="mt-5 flex items-center justify-between gap-3">
                <Button
                  disabled={!optionId || answer.isPending}
                  onClick={() => answer.mutate({ questionId: session.question.id, optionId })}
                >
                  {answer.isPending ? 'Saving…' : 'Submit answer'}
                </Button>
                <span className="font-mono text-xs text-ink-subtle">
                  {session.attempt.answerCount} answered so far
                </span>
              </div>

              {answer.isError && (
                <p
                  role="alert"
                  className="mt-3 rounded-[var(--radius-md)] border border-status-error-border bg-status-error-bg p-3 text-sm text-status-error"
                >
                  {errorText(answer.error)}
                </p>
              )}
            </Card>
          )}

          {session?.result && (
            <Card variant="accent">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-xs font-semibold tracking-wider text-brand uppercase">
                  Assessment complete · {session.attempt.family?.title || selectedFamily?.title}
                </p>
                <Badge
                  variant={
                    session.result.evidenceStatus === 'ASSESSED'
                      ? 'ok'
                      : session.result.evidenceStatus === 'PROVISIONAL'
                        ? 'warn'
                        : 'neutral'
                  }
                >
                  {session.result.evidenceStatus?.toLowerCase().replaceAll('_', ' ')}
                </Badge>
              </div>

              <div className="mt-4 flex flex-wrap items-baseline justify-between gap-4 border-b border-border-subtle pb-4">
                <h2 className="text-2xl font-bold text-ink">
                  {session.result.resultLevel
                    ? `${session.result.resultLevel.toLowerCase()} placement`
                    : 'More evidence needed'}
                </h2>
                <p className="font-mono text-2xl font-bold text-brand">{session.result.score}%</p>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-ink-muted">
                {session.result.evidenceStatus === 'ASSESSED'
                  ? 'This placement is based on demonstrated answers across the required levels.'
                  : session.result.evidenceStatus === 'PROVISIONAL'
                    ? 'This is a provisional placement. Start with the beginner path and retake after practice for stronger evidence.'
                    : 'There were not enough answers to place you. You can retake the assessment.'}{' '}
                Score: {session.result.score}%.
              </p>

              {session.result.weakSkills?.length > 0 && (
                <div className="mt-4">
                  <p className="text-xs font-semibold tracking-wide text-ink uppercase">
                    Topics to strengthen
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {session.result.weakSkills.map((skill) => (
                      <Badge key={skill} variant="warn">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/dashboard"
                  className="inline-flex items-center justify-center rounded-[var(--radius-md)] bg-brand px-4 py-2.5 text-sm font-semibold text-brand-ink hover:bg-brand-hover"
                >
                  See recommendations
                </Link>
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSession(null);
                    setFeedback(null);
                  }}
                >
                  Retake assessment
                </Button>
              </div>
            </Card>
          )}

          {activeAttempts.length > 0 && !session && (
            <Card>
              <h2 className="text-base font-semibold text-ink">Resume an assessment</h2>
              <div className="mt-3 divide-y divide-border-subtle">
                {activeAttempts.slice(0, 3).map((attempt) => (
                  <div
                    key={attempt.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <span className="text-sm text-ink">
                      {attempt.family.title}{' '}
                      <span className="font-mono text-xs text-ink-subtle">
                        · {attempt.answerCount} answered
                      </span>
                    </span>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={async () => {
                        try {
                          const result = await apiClient.get(`/assessments/attempts/${attempt.id}`);
                          setSession({
                            attempt: result.attempt,
                            question: result.question,
                            result: null,
                          });
                          setFamilySlug(result.attempt.family.slug);
                        } catch (resumeError) {
                          setFeedback({ error: errorText(resumeError) });
                        }
                      }}
                    >
                      Resume
                    </Button>
                  </div>
                ))}
              </div>
              {feedback?.error && (
                <p role="alert" className="mt-2 text-sm text-status-error">
                  {feedback.error}
                </p>
              )}
            </Card>
          )}
        </section>

        <aside className="space-y-5">
          <Card>
            <h2 className="text-base font-semibold text-ink">Placement history</h2>
            <div className="mt-4 space-y-3">
              {completedAttempts.slice(0, 5).map((attempt) => (
                <div key={attempt.id} className="border-l-2 border-brand-border pl-3">
                  <p className="text-sm font-medium text-ink">{attempt.family.title}</p>
                  <p className="mt-1 font-mono text-xs text-ink-muted">
                    {attempt.resultLevel?.toLowerCase() || 'unplaced'} ·{' '}
                    {attempt.evidenceStatus.toLowerCase().replaceAll('_', ' ')} ·{' '}
                    {new Date(attempt.completedAt || attempt.startedAt).toLocaleDateString()}
                  </p>
                  {attempt.weakSkills.length > 0 && (
                    <p className="mt-1 text-xs text-ink-subtle">
                      Review: {attempt.weakSkills.join(', ')}
                    </p>
                  )}
                </div>
              ))}
              {!completedAttempts.length && (
                <p className="text-sm text-ink-muted">
                  Your saved assessment results will appear here.
                </p>
              )}
            </div>
          </Card>

          <Card variant="subtle">
            <h2 className="text-base font-semibold text-ink">What this result means</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              It estimates your topic coverage. It does not certify a skill or predict a job
              outcome. Recommendations show their evidence and gaps.
            </p>
          </Card>
        </aside>
      </div>
    </div>
  );
}
