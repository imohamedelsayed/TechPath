const VARIANT_CLASSES = {
  ok: 'border-status-ok-border bg-status-ok-bg text-status-ok',
  warn: 'border-status-warn-border bg-status-warn-bg text-status-warn',
  error: 'border-status-error-border bg-status-error-bg text-status-error',
  neutral: 'border-border-subtle bg-surface-subtle text-ink-muted',
};

const VARIANT_SYMBOLS = {
  ok: '✓',
  warn: '!',
  error: '×',
  neutral: '•',
};

export function StatusBadge({ variant = 'neutral', label }) {
  const classes = VARIANT_CLASSES[variant] || VARIANT_CLASSES.neutral;
  const symbol = VARIANT_SYMBOLS[variant] || VARIANT_SYMBOLS.neutral;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${classes}`}
    >
      <span aria-hidden="true" className="font-semibold">
        {symbol}
      </span>
      <span>{label}</span>
    </span>
  );
}
