import { Link } from 'react-router-dom';
import { Badge } from '../components/ui/Badge.jsx';
import { Card } from '../components/ui/Card.jsx';

function PillarIcon({ index }) {
  if (index === 0) {
    return (
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="h-4 w-4">
        <circle cx="10" cy="10" r="6.5" stroke="currentColor" strokeWidth="1.5" />
        <path
          d="m12.8 7.2-1.9 4.5-4.5 1.9 1.9-4.5 4.5-1.9Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (index === 1) {
    return (
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="h-4 w-4">
        <path
          d="M4.5 5.5h11M4.5 10h7.5M4.5 14.5h11"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <circle cx="14.5" cy="10" r="1.75" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="h-4 w-4">
      <path
        d="M4 14.5 8 10.5l3 2.5 5-6"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12.5 7H16v3.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const PILLARS = [
  {
    no: '01',
    title: 'Find a direction',
    body: 'Compare technology tracks by skills, level, time commitment, and the kind of engineering work you want to do.',
  },
  {
    no: '02',
    title: 'Learn in the right order',
    body: 'Follow a dependency-ordered sequence that makes prerequisites visible and keeps your next step small.',
  },
  {
    no: '03',
    title: 'Keep your momentum',
    body: 'Track topics, revisit your plan as your pace changes, and compare reviewed resources with visible access details.',
  },
];

const WORKFLOW_PREVIEW = [
  {
    step: '01',
    title: 'Adaptive placement',
    meta: 'Per-skill evidence',
    detail: 'Measures topic coverage separately from self-reported experience.',
  },
  {
    step: '02',
    title: 'Prerequisite DAG',
    meta: 'Ordered stages',
    detail: 'Surfaces foundational gaps before you tackle advanced topics.',
  },
  {
    step: '03',
    title: 'Curated library',
    meta: 'Verified access',
    detail: 'Every resource lists format, difficulty, language, and pricing.',
  },
];

export function HomePage() {
  return (
    <div className="space-y-20 sm:space-y-24">
      <section className="animate-fade-up relative grid gap-10 pt-2 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
        <div>
          <Badge variant="brand">
            <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />
            Free and paid options clearly labelled
          </Badge>

          <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-ink sm:text-5xl lg:text-[3.4rem]">
            A clearer path into tech starts with your next step.
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-muted sm:text-lg">
            Choose a track that fits your interests, see the skills it takes, and turn a big
            ambition into a structured roadmap you can actually follow.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              className="inline-flex items-center justify-center gap-2 rounded-[var(--radius-md)] bg-brand px-5 py-3 text-sm font-semibold text-brand-ink shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-hover hover:shadow-md"
              to="/tracks"
            >
              <span>Explore technology tracks</span>
              <span aria-hidden="true">→</span>
            </Link>
            <Link
              className="inline-flex items-center justify-center rounded-[var(--radius-md)] border border-border-strong bg-surface-elevated px-5 py-3 text-sm font-semibold text-ink shadow-2xs transition-all duration-200 hover:border-ink-subtle hover:bg-surface-subtle"
              to="/register"
            >
              Create a free account
            </Link>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-border-subtle pt-6 text-sm text-ink-muted">
            <span className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-status-ok" aria-hidden="true" />
              Personalised recommendations
            </span>
            <span className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />
              Clear learning sequences
            </span>
            <span className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
              Progress you can see
            </span>
          </div>
        </div>

        <Card variant="glass" className="relative p-6 sm:p-7">
          <div className="flex items-center justify-between border-b border-border-subtle pb-4">
            <div>
              <p className="font-mono text-[11px] font-semibold tracking-wider text-brand uppercase">
                How TechPath works
              </p>
              <p className="mt-0.5 text-sm font-semibold text-ink">
                From placement to weekly execution
              </p>
            </div>
            <Badge variant="ok">21 Tracks</Badge>
          </div>

          <ol className="mt-5 space-y-3">
            {WORKFLOW_PREVIEW.map((item) => (
              <li
                key={item.step}
                className="rounded-[var(--radius-md)] border border-border-subtle bg-surface-elevated/90 p-4 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-border hover:shadow-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full border border-brand-border bg-brand-soft font-mono text-[11px] font-bold text-brand">
                      {item.step}
                    </span>
                    <h2 className="text-sm font-semibold text-ink">{item.title}</h2>
                  </div>
                  <span className="font-mono text-[11px] text-ink-subtle">{item.meta}</span>
                </div>
                <p className="mt-1.5 pl-8 text-xs leading-relaxed text-ink-muted">{item.detail}</p>
              </li>
            ))}
          </ol>
        </Card>
      </section>

      <section aria-labelledby="pillars-heading">
        <div className="mb-8 max-w-2xl">
          <p className="text-xs font-semibold tracking-[0.16em] text-brand uppercase">
            A practical way forward
          </p>
          <h2 id="pillars-heading" className="mt-2 text-2xl font-bold text-ink sm:text-3xl">
            Make your learning time count.
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-ink-muted sm:text-base">
            TechPath helps beginners and returning learners build confidence one useful skill at a
            time.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {PILLARS.map((item, idx) => (
            <Card key={item.no} interactive className="flex flex-col bg-surface-elevated/90">
              <div className="flex items-center justify-between">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] border border-brand-border bg-brand-soft text-brand">
                  <PillarIcon index={idx} />
                </span>
                <span className="font-mono text-xs font-semibold text-ink-subtle tabular-nums">
                  {item.no}
                </span>
              </div>
              <h3 className="mt-5 text-lg font-semibold text-ink">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{item.body}</p>
            </Card>
          ))}
        </div>
      </section>

      <Card variant="glass" className="p-8 sm:p-10">
        <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-brand uppercase">
              Start where you are
            </p>
            <h2 className="mt-2 text-2xl font-bold text-ink sm:text-3xl">
              You don’t need a perfect plan. Just a first step.
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted">
              Browse paths without an account, then save the one you want to follow. Your roadmap
              stays yours to adjust as you grow.
            </p>
          </div>
          <Link
            className="inline-flex items-center justify-center rounded-[var(--radius-md)] bg-brand px-5 py-3 text-sm font-semibold text-brand-ink shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-hover hover:shadow-md"
            to="/tracks"
          >
            Find your track →
          </Link>
        </div>
      </Card>
    </div>
  );
}
