import type { Metadata } from 'next';
import Link from 'next/link';
import { AuctionCard } from '@/components/AuctionCard';
import { Badge, EmptyState, ProgressBar, Stat } from '@/components/ui';
import { cn } from '@/lib/cn';
import { CATEGORIES, CATEGORY_LABEL, MIN_SUCCESS_RATE } from '@/lib/constants';
import { formatRate, formatRating, remainingHours } from '@/lib/format';
import { requireDealer } from '@/lib/auth';
import { getLiveHall } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: '실시간 경매장'
};

export default async function PartnerHallPage({
  searchParams
}: {
  searchParams: { [key: string]: string | string[] | undefined };
}) {
  const viewer = await requireDealer('/partner/hall');
  const auctions = await getLiveHall();

  const category = typeof searchParams.category === 'string' ? searchParams.category : 'all';
  const filtered = category === 'all' ? auctions : auctions.filter((auction) => auction.category === category);
  const myBidAuctionIds = new Set(
    auctions.flatMap((auction) =>
      (auction.bids ?? []).filter((bid) => bid.dealer_id === viewer.id).map((bid) => bid.auction_id)
    )
  );
  const closingSoon = auctions.filter((auction) => remainingHours(auction.ends_at) <= 24).length;

  return (
    <div className="shell py-8 sm:py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="kicker mb-2 text-orange">LIVE AUCTION HALL</div>
          <h1 className="text-[26px] font-extrabold tracking-tight text-ink sm:text-[30px]">실시간 매입 경매장</h1>
          <p className="mt-2 text-[12.5px] text-ink-2">
            비공개 입찰 · 다른 딜러의 금액은 보이지 않습니다. 마감 전까지 1회 수정할 수 있습니다.
          </p>
        </div>
        <Link href="/partner/bids" className="btn btn-outline btn-sm">내 입찰 보기</Link>
      </div>

      <div className="lux-card flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[15px] font-extrabold text-ink">{viewer.business_name ?? viewer.display_name}</span>
            <Badge tone={viewer.is_permanently_banned ? 'danger' : 'ok'}>
              {viewer.is_permanently_banned ? '영구 정지' : '인증 딜러'}
            </Badge>
          </div>
          <div className="mt-1 text-[11.5px] text-ink-2">
            ★ {formatRating(viewer.rating)} · 성사율 {formatRate(viewer.success_rate)} · 낙찰 {viewer.total_awards}건
          </div>
          <div className="mt-2 w-48">
            <ProgressBar
              value={viewer.success_rate}
              tone={viewer.success_rate < MIN_SUCCESS_RATE ? 'danger' : viewer.success_rate < 50 ? 'warn' : 'ok'}
              label={`경고 기준 ${MIN_SUCCESS_RATE}%`}
            />
          </div>
        </div>
        <div className="flex gap-2">
          <div className="rounded-xl bg-surface-2 px-4 py-3 text-center">
            <div className="text-[10px] font-bold text-ink-3">열린 경매</div>
            <div className="font-mono text-[18px] font-bold text-ink">{auctions.length}</div>
          </div>
          <div className="rounded-xl bg-surface-2 px-4 py-3 text-center">
            <div className="text-[10px] font-bold text-ink-3">마감 임박</div>
            <div className="font-mono text-[18px] font-bold text-orange">{closingSoon}</div>
          </div>
          <div className="rounded-xl bg-surface-2 px-4 py-3 text-center">
            <div className="text-[10px] font-bold text-ink-3">내 참여</div>
            <div className="font-mono text-[18px] font-bold text-ink">{myBidAuctionIds.size}</div>
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <Link href="/partner/hall" className={cn('chip', category === 'all' && 'chip-on')}>전체</Link>
        {CATEGORIES.map((value) => (
          <Link
            key={value}
            href={`/partner/hall?category=${value}`}
            className={cn('chip', category === value && 'chip-on')}
          >
            {CATEGORY_LABEL[value]}
          </Link>
        ))}
      </div>

      <div className="mt-4">
        {filtered.length === 0 ? (
          <EmptyState
            title="조건에 맞는 진행 중 경매가 없습니다"
            description="새 매물이 등록되면 실시간으로 표시됩니다. 카테고리를 바꿔 보세요."
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((auction) => {
              const hasBid = myBidAuctionIds.has(auction.id);
              return (
                <AuctionCard
                  key={auction.id}
                  href={`/partner/hall/${auction.id}`}
                  category={auction.category}
                  brand={auction.brand}
                  modelName={auction.model_name}
                  reference={auction.reference}
                  photos={auction.photos}
                  guidePriceKrw={auction.guide_price_krw}
                  endsAt={auction.ends_at}
                  status={auction.status}
                  footer={
                    <div className="flex items-center justify-between">
                      <span className={cn('text-[11.5px] font-bold', hasBid ? 'text-ok' : 'text-ink-3')}>
                        {hasBid ? '✓ 내 입찰 완료' : '아직 입찰 전'}
                      </span>
                      <span className="text-[11.5px] font-bold text-orange">
                        {hasBid ? '수정하기 →' : '입찰하기 →'}
                      </span>
                    </div>
                  }
                />
              );
            })}
          </div>
        )}
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        <Stat label="입찰 규칙" value={<span className="text-[15px]">1경매 1입찰</span>} hint="마감 전 1회 수정" />
        <Stat label="낙찰 후" value={<span className="text-[15px]">현장 검수</span>} hint="감가는 판매자 승인" />
        <Stat label="성사율" value={<span className="text-[15px]">{MIN_SUCCESS_RATE}% 이상</span>} hint="미만 시 영구 정지" />
      </div>
    </div>
  );
}
