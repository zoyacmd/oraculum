import React from 'react';

export function FieldLabel({
  htmlFor,
  children,
  hint,
}: {
  htmlFor?: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="mb-1.5 flex items-baseline justify-between gap-2">
      <label
        htmlFor={htmlFor}
        className="text-xs font-semibold tracking-wide uppercase"
        style={{ color: 'var(--text-secondary)' }}
      >
        {children}
      </label>
      {hint && (
        <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
          {hint}
        </span>
      )}
    </div>
  );
}

const baseFieldStyle: React.CSSProperties = {
  background: 'var(--bg-input)',
  border: '1px solid var(--border-subtle)',
  color: 'var(--text-primary)',
};

export function Input({
  className = '',
  style,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`w-full rounded-lg px-3 py-2 text-sm transition-colors placeholder:opacity-50 ${className}`}
      style={{ ...baseFieldStyle, ...style }}
      {...props}
    />
  );
}

export function Textarea({
  className = '',
  style,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={`w-full rounded-lg px-3 py-2 text-sm transition-colors placeholder:opacity-50 ${className}`}
      style={{ ...baseFieldStyle, ...style }}
      {...props}
    />
  );
}

export function Select({
  className = '',
  style,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={`w-full rounded-lg px-3 py-2 text-sm transition-colors ${className}`}
      style={{ ...baseFieldStyle, ...style }}
      {...props}
    >
      {children}
    </select>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full cursor-pointer items-center justify-between gap-4 rounded-xl p-3 text-left transition-colors hover:bg-white/5"
      style={{ border: '1px solid var(--border-subtle)' }}
    >
      <div>
        <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
          {label}
        </div>
        {description && (
          <div className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
            {description}
          </div>
        )}
      </div>
      <span
        className="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors"
        style={{
          background: checked ? 'var(--accent-primary)' : 'rgba(200, 221, 235, 0.2)',
        }}
      >
        <span
          className="inline-block h-4 w-4 rounded-full transition-transform"
          style={{
            background: checked ? 'var(--text-on-accent)' : 'var(--text-primary)',
            transform: checked ? 'translateX(24px)' : 'translateX(4px)',
          }}
        />
      </span>
    </button>
  );
}
