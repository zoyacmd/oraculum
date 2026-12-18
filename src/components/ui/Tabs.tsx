import React from 'react';

export interface TabItem<T extends string> {
  id: T;
  label: string;
  icon?: React.ReactNode;
}

export function Tabs<T extends string>({
  items,
  active,
  onChange,
}: {
  items: TabItem<T>[];
  active: T;
  onChange: (id: T) => void;
}) {
  return (
    <div
      className="flex gap-1.5 overflow-x-auto rounded-xl p-1"
      style={{
        background: 'var(--bg-surface)',
        border: '1px solid var(--border-subtle)',
      }}
      role="tablist"
    >
      {items.map((item) => {
        const isActive = item.id === active;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(item.id)}
            className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all sm:text-sm"
            style={
              isActive
                ? {
                    background: 'var(--bg-surface-elevated)',
                    color: 'var(--accent-primary)',
                    border: '1px solid var(--border-brass)',
                    boxShadow: 'var(--glow-accent)',
                  }
                : {
                    background: 'transparent',
                    color: 'var(--text-muted)',
                    border: '1px solid transparent',
                  }
            }
          >
            {item.icon}
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
