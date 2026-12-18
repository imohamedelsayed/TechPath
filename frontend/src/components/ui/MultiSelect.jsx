import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { errorText } from './States.jsx';

function ChevronIcon({ open }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className={`h-4 w-4 shrink-0 text-ink-subtle transition-transform duration-150 ${
        open ? 'rotate-180' : ''
      }`}
    >
      <path
        d="M5 7.5 10 12.5 15 7.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
    >
      <circle cx="8.75" cy="8.75" r="5" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="m12.5 12.5 3.5 3.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="h-3.5 w-3.5">
      <path
        d="m4 4 8 8M12 4l-8 8"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

function uniqueValues(values) {
  const result = [];
  const seen = new Set();
  for (const value of values || []) {
    if (value == null || seen.has(value)) continue;
    seen.add(value);
    result.push(value);
  }
  return result;
}

export function MultiSelect({
  label,
  ariaLabel,
  ariaLabelledBy,
  options = [],
  selected = [],
  onChange,
  placeholder = 'Select options',
  searchPlaceholder = 'Search options…',
  searchAriaLabel,
  searchThreshold = 6,
  loading = false,
  loadingMessage = 'Loading options…',
  error = null,
  onRetry,
  emptyMessage = 'No options available.',
  noResultsMessage = 'No options match your search.',
  disabled = false,
  required = false,
  hint,
  validationError,
  itemLabel = 'item',
  id,
  className = '',
  panelClassName = '',
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef(null);
  const triggerRef = useRef(null);

  const generatedId = useId();
  const controlId = id || generatedId;
  const labelId = `${controlId}-label`;
  const triggerId = `${controlId}-trigger`;
  const summaryId = `${controlId}-summary`;
  const panelId = `${controlId}-panel`;
  const hintId = hint ? `${controlId}-hint` : undefined;
  const validationId = validationError ? `${controlId}-validation` : undefined;

  const selectedIds = useMemo(() => uniqueValues(selected), [selected]);
  const optionMap = useMemo(
    () => new Map(options.map((option) => [option.value, option])),
    [options],
  );

  const showSearch = options.length > searchThreshold;
  const normalizedQuery = query.trim().toLowerCase();
  const filteredOptions = useMemo(() => {
    if (!normalizedQuery) return options;
    return options.filter((option) => {
      const haystack = [option.label, option.description, option.keywords]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [normalizedQuery, options]);

  const selectedChips = selectedIds
    .map((value) => {
      const option = optionMap.get(value);
      if (option) return option;
      if (loading || error) return null;
      return { value, label: 'Unavailable option' };
    })
    .filter(Boolean);

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  useEffect(() => {
    if (disabled && open) setOpen(false);
  }, [disabled, open]);

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const emit = (nextValues) => {
    onChange?.(uniqueValues(nextValues));
  };

  const toggleValue = (value) => {
    if (disabled) return;
    if (selectedIds.includes(value)) {
      emit(selectedIds.filter((item) => item !== value));
    } else {
      emit([...selectedIds, value]);
    }
  };

  const removeValue = (value) => {
    if (disabled) return;
    emit(selectedIds.filter((item) => item !== value));
  };

  const summaryText =
    selectedIds.length === 0
      ? placeholder
      : `${selectedIds.length} ${itemLabel}${selectedIds.length === 1 ? '' : 's'} selected`;

  const triggerLabelledBy =
    ariaLabelledBy || (label ? `${labelId} ${summaryId}` : undefined);
  const describedBy = [hintId, validationId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={className}>
      {label && (
        <span id={labelId} className="block text-sm font-medium text-ink">
          {label}
          {required && (
            <span aria-hidden="true" className="ml-0.5 text-status-error">
              *
            </span>
          )}
        </span>
      )}

      <div ref={rootRef} className="relative mt-1.5">
        <div
          className={`rounded-[var(--radius-md)] border bg-surface-elevated shadow-2xs transition-all duration-150 ${
            open
              ? 'border-brand ring-2 ring-brand/15'
              : validationError
                ? 'border-status-error hover:border-status-error'
                : 'border-border-strong hover:border-ink-subtle'
          } ${disabled ? 'opacity-60' : ''}`}
        >
          <button
            ref={triggerRef}
            id={triggerId}
            type="button"
            disabled={disabled}
            aria-expanded={open}
            aria-controls={open ? panelId : undefined}
            aria-labelledby={triggerLabelledBy}
            aria-label={!triggerLabelledBy ? ariaLabel || placeholder : undefined}
            aria-required={required || undefined}
            aria-invalid={validationError ? true : undefined}
            aria-describedby={describedBy}
            onClick={() => {
              if (!disabled) setOpen((value) => !value);
            }}
            className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-[var(--radius-md)] px-3.5 py-2.5 text-left text-sm transition-colors disabled:cursor-not-allowed ${
              selectedIds.length === 0 ? 'text-ink-subtle' : 'text-ink'
            }`}
          >
            <span id={summaryId} className="min-w-0 flex-1 font-medium">
              {summaryText}
            </span>
            <ChevronIcon open={open} />
          </button>

          {selectedChips.length > 0 && (
            <div
              className="flex flex-wrap items-center gap-1.5 border-t border-border-subtle px-3 py-2.5"
              aria-label="Selected options"
            >
              {selectedChips.map((option) => (
                <span
                  key={option.value}
                  title={option.label}
                  className="inline-flex max-w-full items-center gap-1 rounded-full border border-brand-border bg-brand-soft py-1 pl-2.5 pr-1 text-xs font-medium text-ink sm:max-w-[17rem]"
                >
                  <span className="truncate">{option.label}</span>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => removeValue(option.value)}
                    aria-label={`Remove ${option.label}`}
                    className="inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-brand/15 hover:text-ink disabled:cursor-not-allowed"
                  >
                    <CloseIcon />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {open && (
          <div
            id={panelId}
            className={`absolute left-0 right-0 z-30 mt-2 overflow-hidden rounded-[var(--radius-lg)] border border-border-subtle bg-surface-elevated shadow-[var(--shadow-elevated)] ${panelClassName}`}
          >
            {showSearch && !loading && !error && options.length > 0 && (
              <div className="border-b border-border-subtle p-3">
                <div className="relative">
                  <SearchIcon />
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={searchPlaceholder}
                    aria-label={searchAriaLabel || searchPlaceholder}
                    className="w-full rounded-[var(--radius-md)] border border-border-strong bg-surface py-2 pl-9 pr-3 text-sm text-ink placeholder:text-ink-subtle shadow-2xs transition-colors hover:border-ink-subtle focus:border-brand"
                  />
                </div>
              </div>
            )}

            <div className="max-h-72 overflow-y-auto p-1.5">
              {loading ? (
                <div
                  role="status"
                  className="flex items-center gap-2.5 px-3 py-4 text-sm text-ink-muted"
                >
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 animate-pulse rounded-full bg-brand"
                  />
                  <span>{loadingMessage}</span>
                </div>
              ) : error ? (
                <div
                  role="alert"
                  className="m-1.5 rounded-[var(--radius-md)] border border-status-error-border bg-status-error-bg px-3.5 py-3 text-sm text-status-error"
                >
                  <p>{errorText(error)}</p>
                  {onRetry && (
                    <button
                      type="button"
                      onClick={onRetry}
                      className="mt-2.5 cursor-pointer rounded-[var(--radius-sm)] border border-status-error-border bg-surface-elevated px-2.5 py-1 text-xs font-semibold text-status-error transition-colors hover:bg-status-error-bg"
                    >
                      Try again
                    </button>
                  )}
                </div>
              ) : options.length === 0 ? (
                <p className="px-3 py-4 text-sm text-ink-muted">{emptyMessage}</p>
              ) : filteredOptions.length === 0 ? (
                <div className="px-3 py-4 text-sm text-ink-muted">
                  <p>{noResultsMessage}</p>
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="mt-2 cursor-pointer text-xs font-semibold text-brand hover:underline"
                  >
                    Clear search
                  </button>
                </div>
              ) : (
                <div role="group" aria-labelledby={labelId}>
                  {filteredOptions.map((option) => {
                    const isSelected = selectedIds.includes(option.value);
                    return (
                      <label
                        key={option.value}
                        className={`flex cursor-pointer items-start gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-sm transition-colors ${
                          isSelected
                            ? 'bg-brand-soft text-ink'
                            : 'text-ink-muted hover:bg-surface-subtle hover:text-ink'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleValue(option.value)}
                          className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-border-strong accent-[var(--brand-primary)]"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium break-words text-ink">
                            {option.label}
                          </span>
                          {option.description && (
                            <span className="mt-0.5 block text-xs leading-relaxed text-ink-muted">
                              {option.description}
                            </span>
                          )}
                        </span>
                        {isSelected && (
                          <span
                            aria-hidden="true"
                            className="mt-0.5 shrink-0 rounded-full border border-brand-border bg-surface-elevated px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wide text-brand uppercase"
                          >
                            Selected
                          </span>
                        )}
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle bg-surface-subtle/60 px-3.5 py-2.5">
              <span className="font-mono text-[11px] text-ink-subtle">
                {selectedIds.length} selected
              </span>
              <div className="flex items-center gap-1.5">
                {selectedIds.length > 0 && (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => emit([])}
                    className="cursor-pointer rounded-[var(--radius-sm)] px-2.5 py-1 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface-elevated hover:text-status-error disabled:cursor-not-allowed"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    triggerRef.current?.focus();
                  }}
                  className="cursor-pointer rounded-[var(--radius-sm)] px-2.5 py-1 text-xs font-semibold text-brand transition-colors hover:bg-brand-soft"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {hint && (
        <span id={hintId} className="mt-1.5 block text-xs font-normal text-ink-subtle">
          {hint}
        </span>
      )}
      {validationError && (
        <span
          id={validationId}
          role="alert"
          className="mt-1.5 block text-xs font-medium text-status-error"
        >
          {validationError}
        </span>
      )}
    </div>
  );
}
