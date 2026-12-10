import { cn } from '@/lib/cn';

export function BrandMark({
  tone = 'dark',
  sub = 'MAISON BODA',
  compact = false,
  className
}: {
  tone?: 'dark' | 'light';
  sub?: string;
  compact?: boolean;
  className?: string;
}) {
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-orange font-display text-[17px] font-bold text-white ring-1 ring-gold/70">
        B
      </span>
      {!compact ? (
        <span className="leading-none">
          <span
            className={cn(
              'block font-display text-[19px] font-semibold tracking-[0.18em]',
              tone === 'light' ? 'text-[#FFF9F2]' : 'text-ink'
            )}
          >
            BODA
          </span>
          <span
            className={cn(
              'mt-1 block text-[9px] font-bold uppercase tracking-[0.16em]',
              tone === 'light' ? 'text-[#C9B7A6]' : 'text-ink-3'
            )}
          >
            {sub}
          </span>
        </span>
      ) : null}
    </span>
  );
}
