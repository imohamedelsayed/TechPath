export function Card({
  children,
  variant = 'default',
  interactive = false,
  className = '',
  as: Component = 'section',
  ...props
}) {
  const variantClasses = {
    default:
      'border border-border-subtle bg-surface-elevated shadow-[var(--shadow-card)]',
    subtle: 'border border-border-subtle bg-surface-subtle/75',
    glass: 'glass-panel',
    accent: 'border border-brand-border bg-brand-soft/60 shadow-[var(--shadow-card)]',
  };

  const interactiveClass = interactive
    ? 'transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-card-hover)] hover:border-brand-border'
    : 'transition-shadow duration-200';

  return (
    <Component
      className={`rounded-[var(--radius-lg)] p-6 ${variantClasses[variant] || variantClasses.default} ${interactiveClass} ${className}`.trim()}
      {...props}
    >
      {children}
    </Component>
  );
}
