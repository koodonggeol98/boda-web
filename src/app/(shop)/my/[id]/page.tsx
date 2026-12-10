import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AwardPanel, type BidCompareRow } from '@/components/AwardPanel';
import { Countdown } from '@/components/Countdown';
import { DepreciationActions, type DepreciationItem } from '@/components/DepreciationActions';
import { DisputeForm } from '@/components/DisputeForm';
import { PhotoGallery } from '@/components/PhotoGallery';
import { AuctionStatusBadge, Badge, Card, DefinitionRow, Notice, SectionHeading } from '@/components/ui';
import { CATEGORY_LABEL, DEPRECIATION_RESPONSE_HOURS } from '@/lib/constants';
import { formatDateTime, formatKrw, num } from '@/lib/format';
import { requireUser } from '@/lib/auth';
import { getAuctionDetail, getSellerDepreciations } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: '경매 상세'
};

export default async function MyAuctionDetailPage({ params }: { params: { id: string } }) {
  const viewer = await requireUser(`/my/${params.id}`);
  const auction = await getAuctionDetail(params.id);

  if (!auction || auction.seller_id !== viewer.id) {
    notFound();
  }

  const bids = [...(auction.bids ?? [])].sort((a, b) => num(b.amount_krw) - num(a.amount_krw));
  const awardedBid = bids.find((bid) => bid.id === auction.awarded_bid_id) ?? null;
  const ended = new Date(auction.ends_at).getTime() <= Date.now();
  const allDepreciations = await getSellerDepreciations(viewer.id);
  const depreciations = allDepreciations.filter((request) => request.auction_id === auction.id);

  const compareRows: BidCompareRow[] = bids.map((bid) => ({
    id: bid.id,
    dealerName: bid.dealer?.business_name ?? bid.dealer?.display_name ?? '인증 딜러',
    amountKrw: num(bid.amount_krw),
    rating: num(bid.dealer?.rating),
    successRate: num(bid.dealer?.success_rate),
    memo: bid.memo,
    submittedAt: bid.submitted_at
  }));

  const pendingRequests: DepreciationItem[] = depreciations
    .filter((request) => request.status === 'pending')
    .map((request) => ({
      id: request.id,
      dealerName: request.dealer?.business_name ?? request.dealer?.display_name ?? '인증 딜러',
      reason: request.reason,
      amountKrw: num(request.amount_krw),
      originalAmountKrw: num(request.original_amount_krw),
      requestedAt: request.requested_at
    }));

  const ai = auction.ai_analysis;
  const timeline = [
    { label: '경매 등록', at: auction.created_at },
    { label: `경매 시작 (${auction.status === 'live' ? '진행 중' : '시작'})`, at: auction.starts_at },
    { label: '낙찰자 선택', at: auction.awarded_at },
    { label: '거래 완료', at: auction.completed_at }
  ].filter((item) => Boolean(item.at));

  return (
    <div className="shell py-8 sm:py-10">
      <Link href="/my" className="text-[12px] font-bold text-ink-2 hover:text-orange">← 내 경매</Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone="muted">{CATEGORY_LABEL[auction.category]}</Badge>
            <AuctionStatusBadge status={auction.status} />
            {auction.status === 'live' ? <Countdown endsAt={auction.ends_at} /> : null}
          </div>
          <h1 className="mt-2 text-[24px] font-extrabold leading-tight tracking-tight text-ink sm:text-[30px]">
            {auction.brand} · {auction.model_name}
          </h1>
          <p className="mt-1 text-[12.5px] text-ink-3">{auction.reference ?? '레퍼런스 미입력'}</p>
        </div>
        <div className="text-right">
          <div className="text-[10.5px] font-semibold text-ink-3">현재 최고 견적</div>
          <div className="font-mono text-[22px] font-bold text-orange">
            {bids[0] ? formatKrw(bids[0].amount_krw) : '—'}
          </div>
          <div className="text-[11px] text-ink-3">입찰 {bids.length}건</div>
        </div>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <Card className="p-3 sm:p-4">
            <PhotoGallery photos={auction.photos ?? []} category={auction.category} alt={`${auction.brand} ${auction.model_name}`} />
          </Card>

          <Card>
            <SectionHeading title="AI 분석 · 스펙" className="mb-3" />
            <div className="flex flex-wrap gap-1.5">
              <Badge tone={ai?.source === 'openai' ? 'ok' : 'warn'}>
                {ai?.source === 'openai' ? 'AI 인식' : '간이 분석'}
              </Badge>
              {typeof ai?.confidence === 'number' ? <Badge tone="muted">신뢰도 {Math.round(ai.confidence * 100)}%</Badge> : null}
              <Badge tone="muted">추정 시세 {formatKrw(auction.guide_price_krw)}</Badge>
            </div>

            <dl className="mt-3">
              <DefinitionRow label="브랜드">{auction.brand}</DefinitionRow>
              <DefinitionRow label="모델명">{auction.model_name}</DefinitionRow>
              <DefinitionRow label="레퍼런스">{auction.reference ?? '—'}</DefinitionRow>
              <DefinitionRow label="제조 연도">{auction.produced_year ?? '—'}</DefinitionRow>
              <DefinitionRow label="구성품">{(auction.components ?? []).join(' · ') || '단품'}</DefinitionRow>
              <DefinitionRow label="하자 이력">{(auction.defects ?? []).join(' · ') || '없음'}</DefinitionRow>
            </dl>

            {auction.condition_note ? (
              <p className="mt-3 rounded-xl bg-surface-2/70 p-3 text-[12px] leading-relaxed text-ink-2">
                {auction.condition_note}
              </p>
            ) : null}

            {ai?.checkpoints && ai.checkpoints.length > 0 ? (
              <ul className="mt-3 space-y-1.5">
                {ai.checkpoints.map((checkpoint) => (
                  <li key={checkpoint} className="flex gap-2 text-[11.5px] text-ink-2">
                    <span className="text-orange">·</span>
                    {checkpoint}
                  </li>
                ))}
              </ul>
            ) : null}
          </Card>

          <Card>
            <SectionHeading
              title="딜러 견적 비교"
              description="비공개 입찰입니다. 금액은 판매자인 나에게만 공개됩니다."
              className="mb-3"
            />
            <AwardPanel auctionId={auction.id} bids={compareRows} awardedBidId={auction.awarded_bid_id} ended={ended} />
          </Card>

          <Card>
            <SectionHeading
              title="감가 승인 · 정산"
              description={`현장 검수 후 ${DEPRECIATION_RESPONSE_HOURS}시간 내 응답하지 않으면 요청이 만료됩니다.`}
              className="mb-3"
            />
            <DepreciationActions requests={pendingRequests} />

            {depreciations.filter((request) => request.status !== 'pending').length > 0 ? (
              <div className="mt-4 space-y-2">
                {depreciations
                  .filter((request) => request.status !== 'pending')
                  .map((request) => (
                    <div key={request.id} className="flex items-center justify-between gap-3 rounded-lg bg-surface-2/60 px-3 py-2 text-[11.5px]">
                      <span className="text-ink-2">
                        {request.dealer?.business_name ?? '딜러'} · {formatKrw(request.amount_krw)} 감가
                      </span>
                      <Badge tone={request.status === 'approved' ? 'ok' : 'danger'}>
                        {request.status === 'approved' ? '승인' : '거절'}
                      </Badge>
                    </div>
                  ))}
              </div>
            ) : null}
          </Card>
        </div>

        <aside className="space-y-4">
          <Card>
            <div className="kicker mb-3 text-orange">AUCTION INFO</div>
            <dl>
              <DefinitionRow label="경매 기간">{Math.round((new Date(auction.ends_at).getTime() - new Date(auction.starts_at).getTime()) / 3_600_000)}시간</DefinitionRow>
              <DefinitionRow label="시작">{formatDateTime(auction.starts_at)}</DefinitionRow>
              <DefinitionRow label="마감">{formatDateTime(auction.ends_at)}</DefinitionRow>
              <DefinitionRow label="희망가">{formatKrw(auction.guide_price_krw)}</DefinitionRow>
              <DefinitionRow label="낙찰가">{awardedBid ? formatKrw(awardedBid.amount_krw) : '—'}</DefinitionRow>
              <DefinitionRow label="낙찰 딜러">
                {awardedBid ? awardedBid.dealer?.business_name ?? awardedBid.dealer?.display_name ?? '인증 딜러' : '—'}
              </DefinitionRow>
            </dl>

            {auction.status === 'awarded' && awardedBid ? (
              <div className="mt-3">
                <Notice tone="ok" title="낙찰 완료">
                  {awardedBid.dealer?.business_name ?? '딜러'}가 {formatKrw(awardedBid.amount_krw)}에 낙찰되었습니다.
                  현장 검수 후 감가 요청이 오면 이 화면에서 승인 여부를 선택하세요.
                </Notice>
              </div>
            ) : null}

            {auction.canceled_reason ? (
              <div className="mt-3">
                <Notice tone="danger" title="거래 결렬">{auction.canceled_reason}</Notice>
              </div>
            ) : null}
          </Card>

          <Card>
            <div className="kicker mb-3 text-orange">TIMELINE</div>
            <ol className="space-y-3">
              {timeline.map((item, index) => (
                <li key={`${item.label}-${index}`} className="flex gap-3">
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-orange" />
                  <div>
                    <div className="text-[12px] font-bold text-ink">{item.label}</div>
                    <div className="text-[11px] text-ink-3">{formatDateTime(item.at)}</div>
                  </div>
                </li>
              ))}
            </ol>
          </Card>

          {awardedBid && (auction.status === 'awarded' || auction.status === 'completed') ? (
            <Card>
              <div className="kicker mb-2 text-orange">SUPPORT</div>
              <p className="text-[11.5px] leading-relaxed text-ink-2">
                거래 중 문제가 생겼나요? 운영팀이 확인 후 양측에 안내합니다.
              </p>
              <div className="mt-3">
                <DisputeForm
                  auctionId={auction.id}
                  targetId={awardedBid.dealer_id}
                  targetName={awardedBid.dealer?.business_name ?? '딜러'}
                />
              </div>
            </Card>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
