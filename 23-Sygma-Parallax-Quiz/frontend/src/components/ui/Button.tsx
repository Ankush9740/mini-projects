import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'danger'
  | 'dark-secondary'
  | 'dark-danger'
  | 'dark-ghost';

export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  icon?: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-ink-on-dark hover:bg-primary-hover active:bg-primary-active border border-transparent shadow-sm disabled:bg-border-strong disabled:text-card',
  secondary:
    'bg-card text-ink border border-border-strong hover:bg-surface-muted active:bg-lavender-soft disabled:opacity-55',
  ghost:
    'bg-transparent text-ink-secondary border border-transparent hover:bg-surface-muted hover:text-ink disabled:opacity-50',
  danger:
    'bg-danger text-ink-on-dark border border-transparent hover:opacity-90 disabled:opacity-50',
  'dark-secondary':
    'bg-deep-elevated text-ink-on-dark border border-deep-border hover:border-lavender/60 active:bg-stage-muted disabled:bg-stage-surface disabled:border-stage-border-muted disabled:text-stage-ink-dim',
  'dark-danger':
    'bg-danger/15 text-danger-soft border border-danger-border/40 hover:bg-danger/25 active:bg-danger/30 disabled:opacity-45',
  'dark-ghost':
    'bg-transparent text-ink-on-dark-muted border border-transparent hover:bg-deep-elevated hover:text-ink-on-dark disabled:opacity-45',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-9 px-3 text-xs font-semibold',
  md: 'min-h-11 px-4 text-sm font-semibold',
  lg: 'min-h-12 px-6 text-base font-semibold',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  icon,
  children,
  disabled,
  className = '',
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`transition-press inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg whitespace-nowrap disabled:cursor-not-allowed ${variantClasses[variant]} ${sizeClasses[size]} ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
      {...rest}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        icon && (
          <span className="inline-flex shrink-0" aria-hidden="true">
            {icon}
          </span>
        )
      )}
      <span>{children}</span>
    </button>
  );
}
