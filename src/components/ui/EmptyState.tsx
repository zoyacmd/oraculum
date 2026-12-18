import React from 'react';
import { Card } from './Card';

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <Card
      variant="midnight"
      padding="lg"
      className="watercolor-wash-card stardust-overlay watercolor-paper relative overflow-hidden text-center"
    >
      {/* Subtle botanical & celestial corner stars */}
      <svg
        width="64"
        height="64"
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="pointer-events-none absolute top-2 right-2 opacity-35"
      >
        <path d="M46 10l1.6 4.4L52 16l-4.4 1.6L46 22l-1.6-4.4L40 16l4.4-1.6L46 10Z" fill="var(--accent-primary)" />
        <circle cx="28" cy="18" r="1.5" fill="var(--accent-arcane)" />
        <path d="M36 4c6 6 9 14 9 22" stroke="var(--border-brass)" strokeWidth="0.9" strokeDasharray="2 3" />
      </svg>

      <div
        className="relative mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full"
        style={{
          background: 'var(--wash-powder)',
          color: 'var(--accent-primary)',
          border: '1px solid var(--border-brass)',
          boxShadow: 'var(--glow-accent)',
        }}
      >
        {icon}
      </div>
      <h3 className="font-heading text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
        {title}
      </h3>
      <p className="mx-auto mt-1 max-w-md text-sm" style={{ color: 'var(--text-muted)' }}>
        {description}
      </p>
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </Card>
  );
}
