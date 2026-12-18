import React from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'parchment' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: React.ReactNode;
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-xs gap-1.5',
  md: 'px-4 py-2 text-sm gap-2',
  lg: 'px-6 py-3 text-base gap-2.5',
};

export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  children,
  className = '',
  style,
  type = 'button',
  ...props
}: ButtonProps) {
  const variantStyles: Record<ButtonVariant, React.CSSProperties> = {
    primary: {
      background: 'var(--accent-primary)',
      color: 'var(--text-on-accent)',
      border: '1px solid var(--accent-primary)',
    },
    secondary: {
      background: 'var(--bg-surface-elevated)',
      color: 'var(--text-primary)',
      border: '1px solid var(--border-subtle)',
    },
    parchment: {
      background: 'var(--surface-accent-soft)',
      color: 'var(--accent-primary)',
      border: '1px solid var(--border-brass)',
    },
    ghost: {
      background: 'transparent',
      color: 'var(--text-secondary)',
      border: '1px solid transparent',
    },
    danger: {
      background: 'var(--surface-blush-soft)',
      color: 'var(--accent-blush)',
      border: '1px solid color-mix(in srgb, var(--accent-blush) 42%, transparent)',
    },
  };

  return (
    <button
      type={type}
      className={`inline-flex cursor-pointer items-center justify-center rounded-lg font-medium transition-all duration-150 hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 ${SIZE_CLASSES[size]} ${className}`}
      style={{ ...variantStyles[variant], ...style }}
      {...props}
    >
      {icon}
      {children}
    </button>
  );
}
