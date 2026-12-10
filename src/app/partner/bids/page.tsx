import type { Metadata } from 'next';
import Link from 'next/link';
import { Countdown } from '@/components/Countdown';
import { DepreciationRequestForm } from '@/components/DepreciationRequestForm';
import { AuctionStatusBadge, Badge, Card, EmptyState, Notice, ProgressBar, SectionHeading, Stat } from '@/components/ui';
import {
  AUCTION_STATUS_LABEL,
  BID_STATUS_LABEL,
  CATEGORY_LABEL,
  DEPRECIATION_STATUS_LABEL,
  MIN_AWARDS_FOR_BAN,
  MIN_SUCCESS_RATE
} from '@/lib/constants';
import { formatDate, formatKrw, formatRate, formatRating, num } from '@/lib/format';
import { requireDealer } from '@/lib/auth';
import { getDealerDepreciations, getMyBids } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: '내 입찰 · 성과'
};

export default async function PartnerBidsPage() {
  const viewer = await requireDealer('/partner/bids');
  const [bids, depreciations] = await Promise.all([getMyBids(viewer.id), getDealerDepreciations(viewer.id)]);

  const selected = bids.filter((bid) => bid.status === 'selected');
  const completedCount = selected.filter((bid) => bid.auction?.status === 'completed').length;
  const activeBids = bids.filter((bid) => bid.status === 'submitted');
  const lostCount = bids.filter((bid) => bid.status === 'lost').length;
  const rate = num(viewer.success_rate);
  const atRisk = !viewer.is_permanently_banned && viewer.total_awards >= MIN_AWARDS_FOR_BAN && rate < MIN_SUCCESS_RATE;

  return (
    <div className="shell py-8 sm:py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="kicker mb-2 text-orange">MY PERFORMANCE</div>
          <h1 className="text-[26px] font-extrabold tracking-tight text-ink sm:text-[30px]">내 입찰 · 낙찰 현황</h1>
          <p className="mt-2 text-[12.5px] text-ink-2">
            성사율은 낙찰 후 실제 거래 완료 비율입니다. {MIN_SUCCESS_RATE}% 미만이면 입찰이 영구 정지됩니다.
          </p>
        </div>
        <Link href="/partner/hall" className="btn btn-outline btn-sm">경매장 가기</Link>
      </div>

      {viewer.is_permanently_banned ? (
        <div className="mb-4">
          <Notice tone="danger" title="영구 입찰 정지 상태입니다">
            {viewer.banned_reason ?? `거래 성사율 ${MIN_SUCCESS_RATE}% 미만으로 정지되었습니다.`}
            {viewer.banned_at ? ` (${formatDate(viewer.banned_at)} 처리)` : ''}
          </Notice>
        </div>
      ) : atRisk ? (
        <div className="mb-4">
          <Notice tone="warn" title="성사율 경고">
            현재 성사율 {formatRate(rate)}로 기준({MIN_SUCCESS_RATE}%) 미만입니다. 낙찰 후 거래를 완료하지 않으면 영구 정지됩니다.
          </Notice>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <Stat label="성사율" value={formatRate(rate)} hint={`낙찰 ${viewer.total_awards}건 중 완료 ${viewer.completed_deals}건`} tone={rate < MIN_SUCCESS_RATE ? 'danger' : 'orange'} />
        <Stat label="진행 중 입찰" value={activeBids.length} hint="마감 전 수정 가능" />
        <Stat label="낙찰" value={selected.length} hint={`미낙찰 ${lostCount}건`} />
        <Stat label="거래 완료" value={completedCount} hint="정산 종료" />
      </div>

      <div className="mt-4 lux-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[12.5px] font-bold text-ink">
            {viewer.business_name ?? viewer.display_name} · ★ {formatRating(viewer.rating)}
          </div>
          <div className="text-[11.5px] text-ink-2">성사율 {formatRate(rate)}</div>
        </div>
        <div className="mt-2">
          <ProgressBar
            value={rate}
            tone={rate < MIN_SUCCESS_RATE ? 'danger' : rate < 50 ? 'warn' : 'ok'}
            label={`영구 정지 기준 ${MIN_SUCCESS_RATE}%`}
          />
        </div>
      </div>

      <div className="mt-8">
        <SectionHeading title="내 입찰 내역" description={`${bids.length}건`} />

        {bids.length === 0 ? (
          <EmptyState
            title="아직 입찰 내역이 없습니다"
            description="경매장에서 매물을 검토하고 비공개 입찰을 제출해 보세요."
            action={<Link href="/partner/hall" className="btn btn-primary btn-sm">경매장 가기</Link>}
          />
        ) : (
          <div className="space-y-3">
            {bids.map((bid) => {
              const auction = bid.auction;
              const request = depreciations.find((item) => item.auction_id === bid.auction_id);
              const canRequestDepreciation =
                bid.status === 'selected' && auction?.status === 'awarded' && !request;

              return (
                <Card key={bid.id} className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {auction ? <Badge tone="muted">{CATEGORY_LABEL[auction.category]}</Badge> : null}
                        <Badge
                          tone={
                            bid.status === 'selected'
                              ? 'ok'
                              : bid.status === 'lost'
                                ? 'muted'
                                : bid.status === 'withdrawn'
                                  ? 'danger'
                                  : 'orange'
                          }
                        >
                          {BID_STATUS_LABEL[bid.status]}
                        </Badge>
                        {auction ? <AuctionStatusBadge status={auction.status} /> : null}
                        {auction?.status === 'live' && auction ? <Countdown endsAt={auction.ends_at} /> : null}
                      </div>
                      <div className="mt-1.5 text-[15px] font-extrabold text-ink">
                        {auction ? `${auction.brand} · ${auction.model_name}` : '경매 정보 없음'}
                      </div>
                      <div className="mt-0.5 text-[11.5px] text-ink-3">
                        {auction ? `${auction.reference ?? '레퍼런스 미입력'} · ${AUCTION_STATUS_LABEL[auction.status]}` : ''}
                      </div>
                      {bid.memo ? <div className="mt-1 text-[11.5px] text-ink-2">“{bid.memo}”</div> : null}
                    </div>

                    <div className="text-right">
                      <div className="text-[10.5px] font-semibold text-ink-3">내 입찰가</div>
                      <div className="font-mono text-[17px] font-bold text-orange">{formatKrw(bid.amount_krw)}</div>
                      <div className="mt-1 text-[11px] text-ink-3">{formatDate(bid.submitted_at)} 제출</div>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-gold/15 pt-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {request ? (
                        <Badge tone={request.status === 'approved' ? 'ok' : request.status === 'rejected' ? 'danger' : 'warn'}>
                          감가 {DEPRECIATION_STATUS_LABEL[request.status]} · {formatKrw(request.amount_krw)}
                        </Badge>
                      ) : null}
                      {bid.status === 'selected' && auction?.status === 'completed' ? (
                        <span className="badge badge-ok">거래 완료 · 정산</span>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {canRequestDepreciation && auction ? (
                        <DepreciationRequestForm
                          auctionId={auction.id}
                          bidId={bid.id}
                          originalAmountKrw={num(bid.amount_krw)}
                        />
                      ) : null}
                      {auction ? (
                        <Link href={`/partner/hall/${auction.id}`} className="btn btn-outline btn-sm">
                          매물 보기
                        </Link>
                      ) : null}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
