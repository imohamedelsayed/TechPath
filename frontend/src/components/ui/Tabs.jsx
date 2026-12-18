export function Tabs({ tabs, activeTab, onChange, ariaLabel = 'Section tabs' }) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="mb-6 inline-flex flex-wrap gap-1 rounded-[var(--radius-md)] border border-border-subtle bg-surface-subtle/85 p-1 shadow-2xs"
    >
      {tabs.map((tab) => {
        const selected = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={selected}
            onClick={() => onChange(tab.id)}
            className={`cursor-pointer rounded-[var(--radius-sm)] px-4 py-2 text-sm font-medium transition-all duration-150 ${
              selected
                ? 'bg-surface-elevated font-semibold text-ink shadow-xs ring-1 ring-border-subtle'
                : 'text-ink-muted hover:bg-surface-elevated/40 hover:text-ink'
            }`}
          >
            {tab.label}
            {tab.count !== undefined && (
              <span
                className={`ml-2 rounded-full px-2 py-0.5 font-mono text-[11px] tabular-nums ${
                  selected
                    ? 'bg-brand-soft text-brand'
                    : 'bg-surface-subtle text-ink-subtle'
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
