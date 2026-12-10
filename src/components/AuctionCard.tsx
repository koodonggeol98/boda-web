import Link from 'next/link';
import type { ReactNode } from 'react';
import { Countdown } from '@/components/Countdown';
import { AuctionStatusBadge, Badge } from '@/components/ui';
import { cn } from '@/lib/cn';
import { CATEGORY_EMOJI, CATEGORY_LABEL } from '@/lib/constants';
import { formatKrw } from '@/lib/format';
import { auctionPhotoUrl } from '@/lib/storage';
import type { AuctionCategory, AuctionStatus } from '@/lib/types';

interface AuctionCardProps {
  href: string;
  category: AuctionCategory;
  brand: string;
  modelName: string;
  reference?: string | null;
  photos?: string[];
  guidePriceKrw?: number | null;
  endsAt?: string | null;
  bidCount?: number;
  status?: AuctionStatus;
  footer?: ReactNode;
  className?: string;
}

export function AuctionCard({
  href,
  category,
  brand,
  modelName,
  reference,
  photos,
  guidePriceKrw,
  endsAt,
  bidCount,
  status,
  footer,
  className
}: AuctionCardProps) {
  const photo = photos?.[0] ? auctionPhotoUrl(photos[0]) : '';

  return (
    <Link
      href={href}
      className={cn(
        'group flex flex-col overflow-hidden rounded-2xl border border-gold/30 bg-surface shadow-lux transition hover:-translate-y-0.5 hover:border-gold/60 hover:shadow-lift',
        className
      )}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-2">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photo}
            alt={`${brand} ${modelName}`}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-ink-3">
            <span className="text-3xl">{CATEGORY_EMOJI[category]}</span>
            <span className="text-[11px] font-semibold">사진 준비 중</span>
          </div>
        )}
        <div className="absolute left-3 top-3 flex gap-1.5">
          <Badge tone="orange">{CATEGORY_LABEL[category]}</Badge>
          {status ? <AuctionStatusBadge status={status} /> : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-3">{brand}</span>
          {endsAt ? <Countdown endsAt={endsAt} /> : null}
        </div>
        <h3 className="mt-1.5 line-clamp-2 text-[15px] font-extrabold leading-snug text-ink">{modelName}</h3>
        {reference ? <p className="mt-1 line-clamp-1 text-[11.5px] text-ink-3">{reference}</p> : null}

        <div className="mt-auto flex items-end justify-between gap-2 pt-4">
          <div>
            <div className="text-[10.5px] font-semibold text-ink-3">AI 추정 시세</div>
            <div className="font-mono text-[15px] font-bold text-orange">{formatKrw(guidePriceKrw)}</div>
          </div>
          {typeof bidCount === 'number' ? (
            <span className="text-[11.5px] font-semibold text-ink-2">입찰 {bidCount}건</span>
          ) : null}
        </div>
      </div>

      {footer ? <div className="border-t border-gold/20 bg-surface-2 px-4 py-3">{footer}</div> : null}
    </Link>
  );
}
