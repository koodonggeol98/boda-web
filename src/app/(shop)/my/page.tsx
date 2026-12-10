import type { Metadata } from 'next';
import Link from 'next/link';
import { Countdown } from '@/components/Countdown';
import { AuctionStatusBadge, Badge, Card, EmptyState, Notice, SectionHeading, Stat } from '@/components/ui';
import { CATEGORY_LABEL, DEPRECIATION_STATUS_LABEL } from '@/lib/constants';
import { formatKrw, num } from '@/lib/format';
import { auctionPhotoUrl } from '@/lib/storage';
import { requireUser } from '@/lib/auth';
import { getMyAuctions, getSellerDepreciations } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: '내 경매'
};

export default async function MyPage({
  searchParams
}: {
  searchParams: { [key: string]: string | string[] | undefined };
}) {
  const viewer = await requireUser('/my');
  const demoCreated = searchParams.demo === '1';
  const [auctions, depreciations] = await Promise.all([
    getMyAuctions(viewer.id),
    getSellerDepreciations(viewer.id)
  ]);

  const live = auctions.filter((auction) => auction.status === 'live');
  const awarded = auctions.filter((auction) => auction.status === 'awarded');
  const completed = auctions.filter((auction) => auction.status === 'completed');
  const bidTotal = live.reduce((sum, auction) => sum + (auction.bids?.length ?? 0), 0);
  const pendingDepreciations = depreciations.filter((request) => request.status === 'pending');
  const ordered = [...auctions].sort((a, b) => {
    const order: Record<string, number> = { live: 0, awarded: 1, completed: 2, expired: 3, canceled: 4 };
    return (order[a.status] ?? 5) - (order[b.status] ?? 5);
  });

  return (
    <div className="shell py-8 sm:py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="kicker mb-2 text-orange">MY BODA</div>
          <h1 className="text-[26px] font-extrabold tracking-tight text-ink sm:text-[30px]">
            {viewer.display_name}님의 경매
          </h1>
          <p className="mt-2 text-[12.5px] text-ink-2">도착한 견적을 비교하고, 낙찰자를 직접 선택하세요.</p>
        </div>
        <Link href="/sell" className="btn btn-primary btn-sm">＋ 새 경매 등록</Link>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <Stat label="진행 중" value={live.length} hint={`도착 견적 ${bidTotal}건`} tone="orange" />
        <Stat label="낙찰 완료" value={awarded.length} hint="검수·정산 진행" />
        <Stat label="거래 완료" value={completed.length} hint="정산 종료" />
      </div>

      {demoCreated ? (
        <div className="mt-4">
          <Notice tone="warn" title="데모 모드">
            새 경매는 저장되지 않았습니다. .env.local 에 Supabase 키를 넣고 schema.sql 을 실행하면 실제로 등록됩니다.
          </Notice>
        </div>
      ) : null}

      {pendingDepreciations.length > 0 ? (
        <div className="mt-4 space-y-2">
          {pendingDepreciations.map((request) => (
            <Notice
              key={request.id}
              tone="warn"
              title="감가 승인 요청이 도착했습니다"
              action={
                <Link href={`/my/${request.auction_id}`} className="btn btn-dark btn-sm">
                  확인하기
                </Link>
              }
            >
              {request.dealer?.business_name ?? request.dealer?.display_name ?? '딜러'} ·{' '}
              {formatKrw(request.amount_krw)} 감가 · {DEPRECIATION_STATUS_LABEL[request.status]}
            </Notice>
          ))}
        </div>
      ) : null}

      <div className="mt-8">
        <SectionHeading title="내 경매 목록" description={`${auctions.length}건`} />

        {ordered.length === 0 ? (
          <EmptyState
            title="아직 등록한 경매가 없습니다"
            description="사진 한 장이면 AI 가 브랜드와 시세를 찾아드립니다."
            action={<Link href="/sell" className="btn btn-primary btn-sm">첫 경매 등록</Link>}
          />
        ) : (
          <div className="space-y-3">
            {ordered.map((auction) => {
              const bids = [...(auction.bids ?? [])].sort((a, b) => num(b.amount_krw) - num(a.amount_krw));
              const topBid = bids[0];
              const photo = auction.photos?.[0] ? auctionPhotoUrl(auction.photos[0]) : '';

              return (
                <Card key={auction.id} className="overflow-hidden p-0">
                  <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-gold/25 bg-surface-2">
                      {photo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={photo} alt={auction.model_name} className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[11px] text-ink-3">사진 없음</div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone="muted">{CATEGORY_LABEL[auction.category]}</Badge>
                        <AuctionStatusBadge status={auction.status} />
                        {auction.status === 'live' ? <Countdown endsAt={auction.ends_at} /> : null}
                      </div>
                      <div className="mt-1.5 truncate text-[15px] font-extrabold text-ink">
                        {auction.brand} · {auction.model_name}
                      </div>
                      <div className="mt-0.5 truncate text-[11.5px] text-ink-3">
                        {auction.reference ?? '레퍼런스 미입력'} · {(auction.components ?? []).join(' · ') || '단품'}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:gap-1">
                      <div className="text-right">
                        <div className="text-[10.5px] font-semibold text-ink-3">{topBid ? '최고 견적' : '견적 대기'}</div>
                        <div className="font-mono text-[16px] font-bold text-orange">
                          {topBid ? formatKrw(topBid.amount_krw) : '—'}
                        </div>
                        <div className="text-[11px] text-ink-3">입찰 {bids.length}건</div>
                      </div>
                      <Link href={`/my/${auction.id}`} className="btn btn-outline btn-sm">
                        {auction.status === 'live' ? '견적 비교' : '상세 보기'}
                      </Link>
                    </div>
                  </div>

                  {auction.status === 'live' && bids.length > 0 ? (
                    <div className="flex flex-wrap gap-2 border-t border-gold/15 bg-surface-2 px-4 py-2.5 sm:px-5">
                      {bids.slice(0, 3).map((bid) => (
                        <span key={bid.id} className="badge badge-muted">
                          {bid.dealer?.business_name ?? bid.dealer?.display_name ?? '인증 딜러'} · {formatKrw(bid.amount_krw)}
                        </span>
                      ))}
                      {bids.length > 3 ? <span className="badge badge-muted">+{bids.length - 3}</span> : null}
                    </div>
                  ) : null}
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
