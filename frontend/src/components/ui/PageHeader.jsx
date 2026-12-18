export function PageHeader({
  eyebrow,
  title,
  text,
  action,
  grid = false,
  className = '',
}) {
  return (
    <header
      className={`relative mb-8 overflow-hidden border-b border-border-subtle pb-6 ${
        grid ? 'rounded-[var(--radius-xl)] border border-border-subtle bg-surface-elevated/70 px-6 pt-6 shadow-[var(--shadow-card)] sm:px-8 sm:pt-7' : ''
      } ${className}`.trim()}
    >
      {grid && (
        <div
          aria-hidden="true"
          className="bg-dot-grid grid-fade-mask pointer-events-none absolute inset-0 opacity-75"
        />
      )}
      <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          {eyebrow && (
            <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-brand uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />
              {eyebrow}
            </p>
          )}
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">{title}</h1>
          {text && (
            <p className="mt-2.5 text-sm leading-relaxed text-ink-muted sm:text-base">{text}</p>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    </header>
  );
}
