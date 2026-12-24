interface BrandMarkProps {
  compact?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const wordmarkClasses = {
  sm: 'text-base tracking-[0.12em]',
  md: 'text-lg tracking-[0.12em]',
  lg: 'text-xl sm:text-2xl tracking-[0.14em]',
};

export function BrandMark({ compact = false, size }: BrandMarkProps) {
  const resolvedSize = size ?? (compact ? 'sm' : 'md');

  return (
    <div className="inline-flex flex-col leading-none select-none">
      <span className={`font-display font-bold text-ink-on-dark ${wordmarkClasses[resolvedSize]}`}>
        PARALLAX
      </span>
      <span className="mt-1 font-sans text-[10px] font-semibold tracking-[0.2em] text-lavender uppercase">
        SYGMA 2027
      </span>
    </div>
  );
}
