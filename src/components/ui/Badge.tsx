import React from 'react';

export function Badge({
  children,
  tone = 'neutral',
  className = '',
}: {
  children: React.ReactNode;
  tone?: 'neutral' | 'starlight' | 'arcane' | 'blush';
  className?: string;
}) {
  const styles: Record<string, React.CSSProperties> = {
    neutral: {
      background: 'var(--surface-tint)',
      color: 'var(--text-secondary)',
      border: '1px solid var(--border-subtle)',
    },
    starlight: {
      background: 'var(--surface-accent-soft)',
      color: 'var(--accent-primary)',
      border: '1px solid var(--border-brass)',
    },
    arcane: {
      background: 'var(--surface-arcane-soft)',
      color: 'var(--accent-arcane)',
      border: '1px solid color-mix(in srgb, var(--accent-arcane) 38%, transparent)',
    },
    blush: {
      background: 'var(--surface-blush-soft)',
      color: 'var(--accent-blush)',
      border: '1px solid color-mix(in srgb, var(--accent-blush) 38%, transparent)',
    },
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${className}`}
      style={styles[tone]}
    >
      {children}
    </span>
  );
}
