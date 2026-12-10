import { CATEGORY_EMOJI } from '@/lib/constants';
import { cn } from '@/lib/cn';
import { auctionPhotoUrl } from '@/lib/storage';
import type { AuctionCategory } from '@/lib/types';

export function PhotoGallery({
  photos,
  category,
  alt
}: {
  photos: string[];
  category: AuctionCategory;
  alt: string;
}) {
  const list = photos.filter(Boolean).slice(0, 6);

  if (list.length === 0) {
    return (
      <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-gold/40 bg-surface-2 text-ink-3">
        <span className="text-4xl">{CATEGORY_EMOJI[category]}</span>
        <span className="text-[12px] font-semibold">등록된 사진이 없습니다</span>
      </div>
    );
  }

  return (
    <div className="grid gap-2">
      <div className="aspect-[4/3] w-full overflow-hidden rounded-2xl border border-gold/30 bg-surface-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={auctionPhotoUrl(list[0])} alt={alt} className="h-full w-full object-cover" />
      </div>
      {list.length > 1 ? (
        <div className="grid grid-cols-4 gap-2">
          {list.slice(1).map((photo, index) => (
            <div
              key={`${photo}-${index}`}
              className="aspect-square overflow-hidden rounded-xl border border-gold/25 bg-surface-2"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={auctionPhotoUrl(photo)}
                alt={`${alt} 추가 사진 ${index + 2}`}
                className={cn('h-full w-full object-cover')}
                loading="lazy"
              />
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
