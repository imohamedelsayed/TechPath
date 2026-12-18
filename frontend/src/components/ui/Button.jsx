export function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  className = '',
  disabled = false,
  ...props
}) {
  const baseStyles =
    'inline-flex items-center justify-center gap-2 rounded-[var(--radius-md)] font-semibold transition-all duration-200 cursor-pointer disabled:cursor-not-allowed disabled:opacity-55 active:scale-[0.99]';

  const sizeStyles = {
    sm: 'px-3.5 py-1.5 text-xs',
    md: 'px-4 py-2.5 text-sm',
  };

  const variantStyles = {
    primary:
      'bg-brand text-brand-ink shadow-xs hover:bg-brand-hover hover:shadow-sm',
    secondary:
      'border border-border-strong bg-surface-elevated text-ink shadow-2xs hover:bg-surface-subtle hover:border-ink-subtle',
    ghost: 'text-ink-muted hover:bg-surface-subtle hover:text-ink',
    danger:
      'border border-status-error-border bg-status-error-bg text-status-error hover:opacity-90',
  };

  const resolvedSize = sizeStyles[size] || sizeStyles.md;
  const resolvedVariant = variantStyles[variant] || variantStyles.primary;

  return (
    <button
      type={type}
      disabled={disabled}
      className={`${baseStyles} ${resolvedSize} ${resolvedVariant} ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
}
