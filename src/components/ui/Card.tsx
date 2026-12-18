import React from 'react';

type CardVariant = 'midnight' | 'tavern' | 'parchment' | 'celestial';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  ornate?: boolean;
}

const PADDING_MAP = {
  none: '',
  sm: 'p-3.5',
  md: 'p-5',
  lg: 'p-6 sm:p-7',
};

export function Card({
  variant = 'midnight',
  padding = 'md',
  ornate = false,
  className = '',
  style,
  children,
  ...props
}: CardProps) {
  const variantStyles: Record<CardVariant, React.CSSProperties> = {
    midnight: {
      backgroundColor: 'var(--bg-surface)',
      border: '1px solid var(--border-subtle)',
      color: 'var(--text-primary)',
    },
    tavern: {
      background:
        'linear-gradient(156deg, color-mix(in srgb, var(--bg-surface-elevated) 88%, var(--accent-primary) 12%) 0%, var(--bg-surface) 100%)',
      border: '1px solid var(--border-brass)',
      color: 'var(--text-primary)',
      boxShadow: 'var(--shadow-card)',
    },
    parchment: {
      background:
        'linear-gradient(156deg, color-mix(in srgb, var(--bg-surface-elevated) 88%, var(--accent-arcane) 12%) 0%, var(--bg-surface) 100%)',
      border: '1px solid var(--border-brass)',
      color: 'var(--text-primary)',
      boxShadow: 'var(--shadow-card)',
    },
    celestial: {
      background:
        'linear-gradient(158deg, var(--bg-surface-elevated) 0%, var(--bg-surface) 100%)',
      border: '1px solid var(--border-brass)',
      color: 'var(--text-primary)',
      boxShadow: 'var(--shadow-card)',
    },
  };

  const surfaceClass =
    variant === 'parchment'
      ? 'library-card watercolor-paper'
      : variant === 'celestial' || variant === 'tavern'
        ? 'library-card-elevated'
        : 'library-card';

  return (
    <div
      className={`relative rounded-xl ${surfaceClass} ${ornate ? 'ornamental-frame' : ''} ${PADDING_MAP[padding]} ${className}`}
      style={{ ...variantStyles[variant], ...style }}
      {...props}
    >
      {ornate && (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2 left-2.5 text-[9px] opacity-60"
            style={{ color: 'var(--accent-primary)' }}
          >
            ✦
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2 right-2.5 text-[9px] opacity-60"
            style={{ color: 'var(--accent-primary)' }}
          >
            ✦
          </span>
        </>
      )}
      {children}
    </div>
  );
}
