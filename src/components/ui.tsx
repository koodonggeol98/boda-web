import Link from 'next/link';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { AUCTION_STATUS_LABEL } from '@/lib/constants';
import type { AuctionStatus } from '@/lib/types';

export type Tone = 'orange' | 'ok' | 'warn' | 'danger' | 'muted';

const TONE_CLASS: Record<Tone, string> = {
  orange: 'badge badge-orange',
  ok: 'badge badge-ok',
  warn: 'badge badge-warn',
  danger: 'badge badge-danger',
  muted: 'badge badge-muted'
};

export function Badge({
  tone = 'muted',
  children,
  className
}: {
  tone?: Tone;
  children: ReactNode;
  className?: string;
}) {
  return <span className={cn(TONE_CLASS[tone], className)}>{children}</span>;
}

const STATUS_TONE: Record<AuctionStatus, Tone> = {
  live: 'orange',
  awarded: 'ok',
  completed: 'ok',
  expired: 'muted',
  canceled: 'danger'
};

export function AuctionStatusBadge({ status }: { status: AuctionStatus }) {
  return <Badge tone={STATUS_TONE[status]}>{AUCTION_STATUS_LABEL[status]}</Badge>;
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('lux-card p-5', className)}>{children}</div>;
}

export function SectionHeading({
  kicker,
  title,
  description,
  action,
  className
}: {
  kicker?: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('mb-5 flex flex-wrap items-end justify-between gap-3', className)}>
      <div>
        {kicker ? <div className="kicker mb-2 text-orange">{kicker}</div> : null}
        <h2 className="font-sans text-[19px] font-extrabold tracking-tight text-ink sm:text-[22px]">{title}</h2>
        {description ? <p className="mt-1.5 text-[13px] leading-relaxed text-ink-2">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function Stat({
  label,
  value,
  hint,
  tone = 'default'
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: 'default' | 'orange' | 'danger';
}) {
  return (
    <div className="lux-card px-4 py-4">
      <div className="text-[11.5px] font-bold uppercase tracking-[0.08em] text-ink-3">{label}</div>
      <div
        className={cn(
          'stat-value mt-2',
          tone === 'orange' && 'text-orange',
          tone === 'danger' && 'text-danger'
        )}
      >
        {value}
      </div>
      {hint ? <div className="mt-1.5 text-[11.5px] text-ink-3">{hint}</div> : null}
    </div>
  );
}

export function ProgressBar({
  value,
  tone = 'ok',
  label
}: {
  value: number;
  tone?: 'ok' | 'warn' | 'danger' | 'orange';
  label?: string;
}) {
  const width = Math.min(100, Math.max(0, value));
  const color =
    tone === 'danger'
      ? 'bg-danger'
      : tone === 'warn'
        ? 'bg-warn'
        : tone === 'orange'
          ? 'bg-orange'
          : 'bg-ok';
  return (
    <div className="w-full">
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
        <div className={cn('h-full rounded-full transition-all', color)} style={{ width: `${width}%` }} />
      </div>
      {label ? <div className="mt-1.5 text-[11px] text-ink-3">{label}</div> : null}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gold/35 bg-surface/60 px-6 py-12 text-center">
      <div className="mb-3 grid h-11 w-11 place-items-center rounded-full bg-orange/10 text-lg text-orange">
        ✦
      </div>
      <div className="text-[14.5px] font-bold text-ink">{title}</div>
      {description ? <p className="mt-1.5 max-w-sm text-[12.5px] leading-relaxed text-ink-2">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function DefinitionRow({
  label,
  children,
  className
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex items-start justify-between gap-4 border-b border-gold/20 py-2.5 last:border-b-0', className)}>
      <dt className="shrink-0 text-[12px] font-semibold text-ink-3">{label}</dt>
      <dd className="text-right text-[13px] font-semibold text-ink">{children}</dd>
    </div>
  );
}

export function Notice({
  tone = 'muted',
  title,
  children,
  action
}: {
  tone?: 'muted' | 'orange' | 'danger' | 'ok' | 'warn';
  title?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  const toneClass =
    tone === 'orange'
      ? 'border-orange/30 bg-orange/5'
      : tone === 'danger'
        ? 'border-danger/30 bg-danger/5'
        : tone === 'ok'
          ? 'border-ok/30 bg-ok/5'
          : tone === 'warn'
            ? 'border-warn/30 bg-warn/5'
            : 'border-gold/30 bg-surface-2/60';

  return (
    <div className={cn('flex flex-wrap items-start justify-between gap-3 rounded-xl border px-4 py-3', toneClass)}>
      <div>
        {title ? <div className="text-[12.5px] font-bold text-ink">{title}</div> : null}
        <div className="text-[12px] leading-relaxed text-ink-2">{children}</div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function TextLink({
  href,
  children,
  className
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn('text-[12.5px] font-bold text-orange underline-offset-4 hover:underline', className)}
    >
      {children}
    </Link>
  );
}
