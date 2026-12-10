import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BidForm } from '@/components/BidForm';
import { Countdown } from '@/components/Countdown';
import { DepreciationRequestForm } from '@/components/DepreciationRequestForm';
import { PhotoGallery } from '@/components/PhotoGallery';
import { AuctionStatusBadge, Badge, Card, DefinitionRow, Notice, SectionHeading } from '@/components/ui';
import { BID_STATUS_LABEL, CATEGORY_LABEL, MIN_SUCCESS_RATE } from '@/lib/constants';
import { formatDateTime, formatKrw, formatRate, formatRating, num } from '@/lib/format';
import { requireDealer } from '@/lib/auth';
import { getAuctionDetail } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: '매물 상세'
};

export default async function PartnerAuctionPage({ params }: { params: { id: string } }) {
  const viewer = await requireDealer(`/partner/hall/${params.id}`);
  const auction = await getAuctionDetail(params.id);

  if (!auction) {
    notFound();
  }

  const myBid = (auction.bids ?? []).find((bid) => bid.dealer_id === viewer.id) ?? null;
  const ended = new Date(auction.ends_at).getTime() <= Date.now();
  const live = auction.status === 'live' && !ended;
  const won = auction.awarded_bid_id !== null && auction.awarded_bid_id === myBid?.id;
  const ai = auction.ai_analysis;

  const disabledReason = !live
    ? auction.status === 'live'
      ? '마감 시각이 지났습니다. 판매자가 낙찰자를 선택할 수 있습니다.'
      : auction.status === 'awarded'
        ? '낙찰이 완료된 경매입니다.'
        : '진행 중인 경매가 아닙니다.'
    : undefined;

  return (
    <div className="shell py-8 sm:py-10">
      <Link href="/partner/hall" className="text-[12px] font-bold text-ink-2 hover:text-orange">← 경매장</Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone="muted">{CATEGORY_LABEL[auction.category]}</Badge>
            <AuctionStatusBadge status={auction.status} />
            {live ? <Countdown endsAt={auction.ends_at} /> : null}
          </div>
          <h1 className="mt-2 text-[24px] font-extrabold leading-tight tracking-tight text-ink sm:text-[30px]">
            {auction.brand} · {auction.model_name}
          </h1>
          <p className="mt-1 text-[12.5px] text-ink-3">{auction.reference ?? '레퍼런스 미입력'}</p>
        </div>
        <div className="text-right">
          <div className="text-[10.5px] font-semibold text-ink-3">AI 추정 시세</div>
          <div className="font-mono text-[22px] font-bold text-orange">{formatKrw(auction.guide_price_krw)}</div>
          <div className="text-[11px] text-ink-3">마감 {formatDateTime(auction.ends_at)}</div>
        </div>
      </div>

      {won ? (
        <div className="mt-4">
          <Notice tone="ok" title="내가 낙찰받은 매물입니다">
            {formatKrw(myBid?.amount_krw ?? 0)}에 낙찰되었습니다. 현장 검수 후 하자가 확인되면 감가 요청을 보낼 수 있습니다.
          </Notice>
        </div>
      ) : null}

      <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <Card className="p-3 sm:p-4">
            <PhotoGallery photos={auction.photos ?? []} category={auction.category} alt={`${auction.brand} ${auction.model_name}`} />
          </Card>

          <Card>
            <SectionHeading title="AI 스펙 리포트" className="mb-3" />
            <div className="flex flex-wrap gap-1.5">
              <Badge tone={ai?.source === 'openai' ? 'ok' : 'warn'}>
                {ai?.source === 'openai' ? 'AI 인식' : '간이 분석'}
              </Badge>
              {typeof ai?.confidence === 'number' ? <Badge tone="muted">신뢰도 {Math.round(ai.confidence * 100)}%</Badge> : null}
              <Badge tone="muted">판매자 희망가 {formatKrw(auction.guide_price_krw)}</Badge>
            </div>

            <dl className="mt-3">
              <DefinitionRow label="브랜드">{auction.brand}</DefinitionRow>
              <DefinitionRow label="모델명">{auction.model_name}</DefinitionRow>
              <DefinitionRow label="레퍼런스">{auction.reference ?? '—'}</DefinitionRow>
              <DefinitionRow label="제조 연도">{auction.produced_year ?? '—'}</DefinitionRow>
              <DefinitionRow label="구성품">{(auction.components ?? []).join(' · ') || '단품'}</DefinitionRow>
              <DefinitionRow label="하자 이력">
                {auction.defects && auction.defects.length > 0 ? (
                  <span className="text-danger">{(auction.defects ?? []).join(' · ')}</span>
                ) : (
                  '신고된 하자 없음'
                )}
              </DefinitionRow>
              <DefinitionRow label="판매자">보다 인증 판매자</DefinitionRow>
            </dl>

            {auction.condition_note ? (
              <p className="mt-3 rounded-xl bg-surface-2/70 p-3 text-[12px] leading-relaxed text-ink-2">
                {auction.condition_note}
              </p>
            ) : null}

            {ai?.checkpoints && ai.checkpoints.length > 0 ? (
              <div className="mt-4">
                <div className="text-[11.5px] font-bold text-ink-2">검수 체크포인트</div>
                <ul className="mt-2 space-y-1.5">
                  {ai.checkpoints.map((checkpoint) => (
                    <li key={checkpoint} className="flex gap-2 text-[11.5px] text-ink-2">
                      <span className="text-orange">·</span>
                      {checkpoint}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </Card>

          <Card>
            <SectionHeading title="입찰 안내" className="mb-3" />
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-surface-2/70 p-3">
                <div className="text-[11.5px] font-bold text-ink">비공개 입찰</div>
                <p className="mt-1 text-[11px] leading-relaxed text-ink-2">
                  다른 딜러의 입찰 금액은 공개되지 않습니다. 판매자에게만 전달됩니다.
                </p>
              </div>
              <div className="rounded-xl bg-surface-2/70 p-3">
                <div className="text-[11.5px] font-bold text-ink">수정 규칙</div>
                <p className="mt-1 text-[11px] leading-relaxed text-ink-2">
                  마감 전까지 내 입찰 1건을 수정할 수 있습니다. 마감 후에는 변경 불가합니다.
                </p>
              </div>
              <div className="rounded-xl bg-surface-2/70 p-3">
                <div className="text-[11.5px] font-bold text-ink">감가 승인제</div>
                <p className="mt-1 text-[11px] leading-relaxed text-ink-2">
                  현장 검수에서 감가가 발생하면 판매자 승인 후 금액이 조정됩니다.
                </p>
              </div>
              <div className="rounded-xl bg-surface-2/70 p-3">
                <div className="text-[11.5px] font-bold text-ink">성사율</div>
                <p className="mt-1 text-[11px] leading-relaxed text-ink-2">
                  성사율이 {MIN_SUCCESS_RATE}% 미만이면 영구 입찰 정지됩니다. 신중히 입찰해 주세요.
                </p>
              </div>
            </div>
          </Card>
        </div>

        <aside className="space-y-4">
          <Card>
            <div className="kicker mb-2 text-orange">PRIVATE BID</div>
            <div className="mb-3 text-[15px] font-extrabold text-ink">
              {myBid ? '내 입찰' : '비공개 입찰하기'}
            </div>

            {myBid ? (
              <div className="mb-3 rounded-xl border border-gold/25 bg-surface-2/70 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11.5px] text-ink-2">내 입찰가</span>
                  <span className="font-mono text-[15px] font-bold text-orange">{formatKrw(myBid.amount_krw)}</span>
                </div>
                <div className="mt-1 flex items-center justify-between">
                  <span className="text-[11.5px] text-ink-2">상태</span>
                  <Badge tone={myBid.status === 'selected' ? 'ok' : myBid.status === 'lost' ? 'muted' : 'orange'}>
                    {BID_STATUS_LABEL[myBid.status]}
                  </Badge>
                </div>
                {myBid.memo ? <div className="mt-1.5 text-[11px] text-ink-3">“{myBid.memo}”</div> : null}
              </div>
            ) : null}

            <BidForm
              auctionId={auction.id}
              guidePriceKrw={auction.guide_price_krw}
              myBid={myBid ? { amount_krw: num(myBid.amount_krw), memo: myBid.memo } : null}
              disabled={!live}
              disabledReason={disabledReason}
            />
          </Card>

          {won && myBid ? (
            <Card>
              <div className="kicker mb-2 text-orange">AFTER AWARD</div>
              <div className="text-[13px] font-extrabold text-ink">감가 요청</div>
              <p className="mt-1 text-[11.5px] leading-relaxed text-ink-2">
                현장 검수에서 사진과 다른 하자가 확인되었나요? 사유와 금액을 남기면 판매자가 승인 여부를 결정합니다.
              </p>
              <div className="mt-3">
                <DepreciationRequestForm
                  auctionId={auction.id}
                  bidId={myBid.id}
                  originalAmountKrw={num(myBid.amount_krw)}
                />
              </div>
            </Card>
          ) : null}

          <Card>
            <div className="kicker mb-2 text-orange">DEALER</div>
            <div className="text-[14px] font-extrabold text-ink">{viewer.business_name ?? viewer.display_name}</div>
            <div className="mt-1 text-[11.5px] text-ink-2">
              ★ {formatRating(viewer.rating)} · 성사율 {formatRate(viewer.success_rate)} · 낙찰 {viewer.total_awards}건
            </div>
            <Link href="/partner/bids" className="btn btn-outline btn-sm mt-3 w-full">내 입찰 · 성과 보기</Link>
          </Card>
        </aside>
      </div>
    </div>
  );
}
