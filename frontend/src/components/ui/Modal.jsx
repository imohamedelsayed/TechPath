import { useEffect } from 'react';
import { Button } from './Button.jsx';

export function Modal({ open, onClose, title, eyebrow, children }) {
  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xs"
      style={{ backgroundColor: 'var(--bg-backdrop)' }}
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-heading"
        className="animate-modal-in max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[var(--radius-xl)] border border-border-subtle bg-surface-elevated p-6 shadow-[var(--shadow-elevated)] sm:p-8"
      >
        <div className="flex items-start justify-between gap-4 border-b border-border-subtle pb-4">
          <div>
            {eyebrow && (
              <p className="font-mono text-xs font-semibold tracking-[0.14em] text-brand uppercase">
                {eyebrow}
              </p>
            )}
            <h2 id="modal-heading" className="mt-1 text-2xl font-bold text-ink">
              {title}
            </h2>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close details">
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="h-3.5 w-3.5">
              <path
                d="m4 4 8 8M12 4l-8 8"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            </svg>
            <span>Close</span>
          </Button>
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
}
