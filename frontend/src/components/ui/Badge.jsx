const BADGE_VARIANTS = {
  ok: 'border-status-ok-border bg-status-ok-bg text-status-ok',
  warn: 'border-status-warn-border bg-status-warn-bg text-status-warn',
  error: 'border-status-error-border bg-status-error-bg text-status-error',
  info: 'border-status-info-border bg-status-info-bg text-status-info',
  brand: 'border-brand-border bg-brand-soft text-brand',
  neutral: 'border-border-subtle bg-surface-subtle text-ink-muted',
};

export function Badge({ variant = 'neutral', children, className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs leading-5 font-medium ${BADGE_VARIANTS[variant] || BADGE_VARIANTS.neutral} ${className}`.trim()}
    >
      {children}
    </span>
  );
}
