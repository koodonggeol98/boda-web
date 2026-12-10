import Link from 'next/link';
import { AuctionCard } from '@/components/AuctionCard';
import { Countdown } from '@/components/Countdown';
import { Badge, Card, EmptyState, SectionHeading, Stat } from '@/components/ui';
import { CATEGORY_EMOJI, CATEGORY_LABEL, MAX_AUCTION_HOURS, MIN_SUCCESS_RATE } from '@/lib/constants';
import { formatDate, formatKrw, num } from '@/lib/format';
import { getArchive, getMyAuctions, getPublicFeed, getViewer } from '@/lib/queries';

export const dynamic = 'force-dynamic';

const STEPS = [
  {
    title: '사진 촬영',
    body: '정면·측면·각인·보증서까지. 가이드에 맞춰 찍으면 AI 인식률이 올라갑니다.',
    icon: '📸'
  },
  {
    title: 'AI 모델 인식',
    body: '브랜드·레퍼런스·추정 시세를 자동으로 채웁니다. 확인 후 바로 수정할 수 있습니다.',
    icon: '✨'
  },
  {
    title: '구성품 · 상태',
    body: '보증서·박스·여분 링크와 하자 이력을 밝혀 분쟁 없이 거래를 끝냅니다.',
    icon: '🧾'
  },
  {
    title: '비공개 경매',
    body: `최대 ${MAX_AUCTION_HOURS}시간, 인증 딜러의 비공개 견적을 비교하고 직접 낙찰자를 고릅니다.`,
    icon: '🔨'
  }
];

const TRUST = [
  {
    title: '3단 딜러 심사',
    body: '사업자등록증 · 매장 사진 · SNS/쇼핑몰을 운영팀이 확인한 사업자만 입찰합니다.'
  },
  {
    title: '비공개 입찰',
    body: '다른 딜러의 입찰 금액은 서로에게 공개되지 않습니다. 판매자에게만 보입니다.'
  },
  {
    title: '감가 승인제',
    body: '현장 검수에서 감가 요청이 오면 판매자가 승인해야만 거래가 확정됩니다.'
  },
  {
    title: `성사율 ${MIN_SUCCESS_RATE}% 미만 영구 정지`,
    body: '낙찰 후 거래를 미루거나 회피하는 딜러는 성사율이 떨어져 자동으로 입찰이 정지됩니다.'
  }
];

export default async function HomePage() {
  const viewer = await getViewer('shop');
  const [feed, archive, myAuctions] = await Promise.all([
    getPublicFeed(),
    getArchive(),
    viewer ? getMyAuctions(viewer.id) : Promise.resolve([])
  ]);

  const myLive = myAuctions.filter((auction) => auction.status === 'live');
  const myBidTotal = myLive.reduce((sum, auction) => sum + (auction.bids?.length ?? 0), 0);

  return (
    <div className="pb-4">
      <div className="shell pt-6 sm:pt-8">
        <section className="lux-hero">
          <div className="relative z-10 grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-center">
            <div>
              <span className="kicker inline-flex rounded-full border border-white/40 px-3 py-1 text-[#FFF3E6]">
                Maison BODA · Private Auction
              </span>
              <h1 className="mt-4 text-[30px] font-extrabold leading-[1.22] text-white text-shadow-lux sm:text-[42px]">
                찍는 순간,
                <br />
                120시간의 비공개 경매가 열립니다
              </h1>
              <p className="mt-4 max-w-xl text-[13.5px] leading-relaxed text-[#FFE6D2] sm:text-[14.5px]">
                AI 가 브랜드와 레퍼런스를 인식해 시세를 잡고, 사업자 심사를 통과한 딜러들만 견적을 냅니다.
                감가가 발생하면 승인 전까지 거래가 확정되지 않습니다.
              </p>

              <div className="mt-6 flex flex-wrap gap-2.5">
                <Link href="/sell" className="btn btn-dark px-6">
                  내 시계 · 주얼리 시세 받기
                </Link>
                <Link href="#live" className="btn border border-white/55 px-5 text-white hover:bg-white/10">
                  지금 열린 경매 보기
                </Link>
              </div>

              <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[11.5px] font-semibold text-[#FFE6D2]">
                <span>✓ 등록 무료</span>
                <span>✓ 인증 딜러 비공개 입찰</span>
                <span>✓ 감가 승인제</span>
              </div>
            </div>

            <div className="hidden rounded-2xl border border-white/25 bg-[#231914]/35 p-5 backdrop-blur-sm lg:block">
              <div className="kicker text-[#FFD9B8]">How BODA works</div>
              <div className="mt-3 space-y-2.5">
                {STEPS.map((step, index) => (
                  <div key={step.title} className="flex items-start gap-3 rounded-xl bg-white/5 px-3 py-2.5">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#FFF9F2] font-mono text-[11px] font-bold text-orange">
                      {index + 1}
                    </span>
                    <div>
                      <div className="text-[12.5px] font-bold text-white">{step.title}</div>
                      <div className="mt-0.5 text-[11px] leading-relaxed text-[#F5DCC8]">{step.body}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <Stat label="인증 딜러" value={<span>128<span className="text-[14px]">곳</span></span>} hint="사업자·매장·SNS 심사 통과" />
          <Stat label="평균 낙찰" value={<span>41<span className="text-[14px]">시간</span></span>} hint="120시간 이내" />
          <Stat label="감가 승인제" value={<span>100<span className="text-[14px]">%</span></span>} hint="판매자 동의 필수" tone="orange" />
          <Stat label="최대 기간" value={<span>120<span className="text-[14px]">시간</span></span>} hint="5일 비공개 입찰" />
        </section>

        {viewer && myLive.length > 0 ? (
          <section className="mt-12">
            <SectionHeading
              kicker="MY AUCTIONS"
              title="내 진행 중 경매"
              description={`딜러 견적 ${myBidTotal}건이 도착했습니다. 마감 전까지 비교하고 낙찰자를 선택하세요.`}
              action={<Link href="/my" className="btn btn-outline btn-sm">전체 보기</Link>}
            />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {myLive.map((auction) => (
                <AuctionCard
                  key={auction.id}
                  href={`/my/${auction.id}`}
                  category={auction.category}
                  brand={auction.brand}
                  modelName={auction.model_name}
                  reference={auction.reference}
                  photos={auction.photos}
                  guidePriceKrw={auction.guide_price_krw}
                  endsAt={auction.ends_at}
                  bidCount={auction.bids?.length ?? 0}
                  status={auction.status}
                  footer={
                    <div className="flex items-center justify-between text-[11.5px] font-semibold text-ink-2">
                      <span>최고 견적</span>
                      <span className="font-mono text-orange">
                        {formatKrw(
                          (auction.bids ?? []).reduce((max, bid) => Math.max(max, num(bid.amount_krw)), 0) || null
                        )}
                      </span>
                    </div>
                  }
                />
              ))}
            </div>
          </section>
        ) : null}

        <section id="live" className="mt-12 scroll-mt-24">
          <SectionHeading
            kicker="LIVE NOW"
            title="지금 열린 비공개 경매"
            description="인증 딜러만 입찰할 수 있습니다. 금액은 공개되지 않습니다."
          />

          {feed.length === 0 ? (
            <EmptyState title="진행 중인 경매가 없습니다" description="첫 경매의 주인공이 되어 보세요." action={<Link href="/sell" className="btn btn-primary btn-sm">경매 등록</Link>} />
          ) : (
            <Card className="divide-y divide-gold/15 p-0">
              {feed.map((item) => (
                <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-surface-2 text-lg">
                      {CATEGORY_EMOJI[item.category]}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-[13.5px] font-extrabold text-ink">
                        {item.brand} · {item.model_name}
                      </div>
                      <div className="mt-0.5 text-[11.5px] text-ink-3">
                        {CATEGORY_LABEL[item.category]} · 입찰 {item.bid_count}건 · {item.components.join(' · ') || '단품'}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Countdown endsAt={item.ends_at} />
                    <Badge tone="muted">딜러 전용</Badge>
                  </div>
                </div>
              ))}
            </Card>
          )}

          <p className="mt-3 text-[11.5px] text-ink-3">
            사업자 딜러이신가요? <Link href="/partner" className="font-bold text-orange underline-offset-4 hover:underline">보다_파트너용 입점 안내</Link>
          </p>
        </section>

        <section id="how" className="mt-14 scroll-mt-24">
          <SectionHeading
            kicker="FOUR STEPS"
            title="누구나 4단계로 따라합니다"
            description="사진을 찍고, AI 인식 결과를 확인하고, 구성품을 고른 뒤 기간을 정하면 끝입니다."
          />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, index) => (
              <div key={step.title} className="lux-card p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xl">{step.icon}</span>
                  <span className="font-display text-[22px] font-semibold text-gold/70">0{index + 1}</span>
                </div>
                <div className="mt-3 text-[14.5px] font-extrabold text-ink">{step.title}</div>
                <p className="mt-1.5 text-[12px] leading-relaxed text-ink-2">{step.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="trust" className="mt-14 scroll-mt-24">
          <SectionHeading
            kicker="SAFETY"
            title="거래가 깨지지 않도록, 장치를 먼저 만들었습니다"
            description="비공개 입찰 · 감가 승인제 · 성사율 관리로 판매자와 딜러 모두를 보호합니다."
          />
          <div className="grid gap-3 sm:grid-cols-2">
            {TRUST.map((item) => (
              <div key={item.title} className="lux-card flex gap-3 p-5">
                <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-orange/10 text-[13px] font-bold text-orange">
                  ✓
                </span>
                <div>
                  <div className="text-[14px] font-extrabold text-ink">{item.title}</div>
                  <p className="mt-1 text-[12px] leading-relaxed text-ink-2">{item.body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-14">
          <SectionHeading
            kicker="ARCHIVE"
            title="최근 낙찰 아카이브"
            description="실제로 거래가 끝난 사례입니다. 브랜드·모델별 시세 감각을 잡아 보세요."
          />
          {archive.length === 0 ? (
            <EmptyState title="아카이브가 아직 없습니다" description="첫 거래가 완료되면 이곳에 기록됩니다." />
          ) : (
            <Card className="p-0">
              {archive.map((item) => (
                <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-gold/15 px-4 py-3.5 last:border-b-0 sm:px-5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px]">{CATEGORY_EMOJI[item.category]}</span>
                      <span className="truncate text-[13px] font-bold text-ink">
                        {item.brand} {item.model_name}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-ink-3">
                      {formatDate(item.completed_at)} 완료 · {item.duration_hours ?? '—'}시간 진행
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-[14px] font-bold text-orange">{formatKrw(item.final_price_krw)}</div>
                    <div className="text-[10.5px] text-ink-3">낙찰가</div>
                  </div>
                </div>
              ))}
            </Card>
          )}
        </section>

        <section className="mt-14 overflow-hidden rounded-2xl border border-gold/30 bg-lux-soft px-6 py-8 sm:px-9">
          <div className="flex flex-wrap items-center justify-between gap-5">
            <div>
              <div className="kicker mb-2 text-orange">START NOW</div>
              <h2 className="text-[22px] font-extrabold tracking-tight text-ink sm:text-[26px]">
                사진 한 장으로, 오늘 안에 견적을 받아보세요
              </h2>
              <p className="mt-2 text-[12.5px] text-ink-2">등록은 무료이고, 낙찰 전까지 비용이 없습니다.</p>
            </div>
            <Link href="/sell" className="btn btn-primary px-6">경매 등록하기</Link>
          </div>
        </section>
      </div>
    </div>
  );
}
