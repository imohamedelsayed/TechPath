export function BrandLogo({
  alt = 'TechPath',
  size = 'md',
  decorative = false,
  className = '',
}) {
  const frameClasses = {
    sm: 'h-9 w-9',
    md: 'h-11 w-11 sm:h-12 sm:w-12',
    lg: 'h-20 w-20 sm:h-24 sm:w-24',
  };

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden ${frameClasses[size] || frameClasses.md} ${className}`.trim()}
    >
      <img
        src="/techpath-logo.png"
        alt={decorative ? '' : alt}
        aria-hidden={decorative || undefined}
        decoding="async"
        className="brand-logo h-full w-full scale-[1.48] select-none object-contain"
      />
    </span>
  );
}
