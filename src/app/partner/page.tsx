import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge, Notice } from '@/components/ui';
import { DEALER_STATUS_LABEL, MIN_AWARDS_FOR_BAN, MIN_SUCCESS_RATE } from '@/lib/constants';
import { formatRate, formatRating } from '@/lib/format';
import { getViewer } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: '파트너 입점 안내',
  description: '사업자 딜러를 위한 보다_파트너용 비공개 매입 경매장.'
};

const PROCESS = [
  {
    step: '01',
    title: '서류 심사',
    body: '사업자등록증, 매장 사진, SNS·쇼핑몰을 제출하면 운영팀이 실제 사업자 여부를 확인합니다.'
  },
  {
    step: '02',
    title: '입점 승인',
    body: '승인된 딜러에게만 경매장이 열립니다. 승인 전에는 금액·매물이 보이지 않습니다.'
  },
  {
    step: '03',
    title: '비공개 입찰',
    body: 'AI 스펙·하자 리포트를 확인하고 한 건당 하나의 비공개 입찰을 제출합니다.'
  }
];

export default async function PartnerLandingPage({
  searchParams
}: {
  searchParams: { [key: string]: string | string[] | undefined };
}) {
  const viewer = await getViewer('partner');
  const state = typeof searchParams.state === 'string' ? searchParams.state : '';
  const isDealer = viewer?.role === 'dealer';
  const approved = isDealer && viewer?.dealer_status === 'approved' && !viewer?.is_permanently_banned;

  return (
    <div>
      <section className="relative overflow-hidden bg-noir text-[#FFF9F2]">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-orange/20 blur-3xl" aria-hidden />
        <div className="shell relative py-12 sm:py-16">
          <span className="kicker inline-flex rounded-full border border-gold/45 px-3 py-1 text-[#F0D6BD]">
            BODA PARTNER · DEALER ONLY
          </span>
          <h1 className="mt-5 max-w-2xl text-[30px] font-extrabold leading-[1.25] tracking-tight sm:text-[42px]">
            사업자 딜러만을 위한,
            <br />
            비공개 매입 경매장
          </h1>
          <p className="mt-4 max-w-xl text-[13.5px] leading-relaxed text-[#D9C6B5]">
            AI 가 정리한 스펙과 하자 리포트로 매물을 빠르게 검토하고, 다른 딜러의 금액을 보지 않은 채
            내 판단으로 입찰하세요. 낙찰 후 거래 성사율이 곧 신뢰가 됩니다.
          </p>

          <div className="mt-7 flex flex-wrap gap-2.5">
            {approved ? (
              <Link href="/partner/hall" className="btn btn-primary px-6">경매장 입장</Link>
            ) : viewer && !isDealer ? (
              <Link href="/partner/apply" className="btn btn-primary px-6">입점 신청하기</Link>
            ) : (
              <Link href="/partner/login" className="btn btn-primary px-6">딜러 로그인</Link>
            )}
            <Link href="/" className="btn border border-white/35 px-5 text-[#FFF9F2] hover:bg-white/10">
              보다 소개
            </Link>
          </div>

          <div className="mt-9 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ['인증 딜러', '128곳'],
              ['평균 낙찰', '41시간'],
              ['입찰 공개', '비공개'],
              ['성사율 기준', `${MIN_SUCCESS_RATE}%`]
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#A9988A]">{label}</div>
                <div className="mt-1 font-display text-[20px] font-semibold text-[#FFF9F2]">{value}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="shell py-10">
        {state === 'banned' ? (
          <div className="mb-4">
            <Notice tone="danger" title="입찰이 정지된 계정입니다">
              거래 성사율 {MIN_SUCCESS_RATE}% 미만으로 영구 정지되었습니다. 이의가 있으면 운영팀에 문의해 주세요.
            </Notice>
          </div>
        ) : null}
        {state === 'pending' ? (
          <div className="mb-4">
            <Notice tone="warn" title="심사 중입니다">
              입점 신청이 접수되어 심사 중입니다. 승인되면 경매장이 열립니다.
            </Notice>
          </div>
        ) : null}
        {state === 'rejected' ? (
          <div className="mb-4">
            <Notice tone="danger" title="입점이 반려되었습니다">
              사업자 서류를 보완해 다시 신청하거나 운영팀에 문의해 주세요.
            </Notice>
          </div>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div>
            <div className="kicker mb-2 text-orange">HOW IT WORKS</div>
            <h2 className="text-[22px] font-extrabold tracking-tight text-ink">입점은 3단계, 입찰은 1분</h2>

            <div className="mt-5 space-y-3">
              {PROCESS.map((item) => (
                <div key={item.step} className="lux-card flex gap-4 p-5">
                  <span className="font-display text-[24px] font-semibold text-gold/70">{item.step}</span>
                  <div>
                    <div className="text-[14.5px] font-extrabold text-ink">{item.title}</div>
                    <p className="mt-1 text-[12px] leading-relaxed text-ink-2">{item.body}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="lux-panel p-4">
                <div className="text-[12.5px] font-extrabold text-ink">비공개 입찰</div>
                <p className="mt-1 text-[11.5px] leading-relaxed text-ink-2">
                  딜러 간 입찰 금액은 공개되지 않습니다. 판매자만 모든 견적을 비교합니다.
                </p>
              </div>
              <div className="lux-panel p-4">
                <div className="text-[12.5px] font-extrabold text-ink">감가 · 분쟁</div>
                <p className="mt-1 text-[11.5px] leading-relaxed text-ink-2">
                  현장 검수 감가는 판매자 승인이 필요하고, 모든 분쟁은 운영팀이 중재합니다.
                </p>
              </div>
              <div className="lux-panel p-4">
                <div className="text-[12.5px] font-extrabold text-ink">성사율 관리</div>
                <p className="mt-1 text-[11.5px] leading-relaxed text-ink-2">
                  낙찰 {MIN_AWARDS_FOR_BAN}건 이상에서 성사율이 {MIN_SUCCESS_RATE}% 미만이면 영구 정지됩니다.
                </p>
              </div>
              <div className="lux-panel p-4">
                <div className="text-[12.5px] font-extrabold text-ink">AI 스펙 리포트</div>
                <p className="mt-1 text-[11.5px] leading-relaxed text-ink-2">
                  브랜드·레퍼런스·추정 시세·체크포인트를 사진에서 자동 정리해 검토 시간을 줄입니다.
                </p>
              </div>
            </div>
          </div>

          <aside className="h-fit space-y-3">
            {isDealer && viewer ? (
              <div className="lux-card p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="kicker mb-1 text-orange">MY PARTNER</div>
                    <div className="text-[16px] font-extrabold text-ink">{viewer.business_name ?? viewer.display_name}</div>
                    <div className="mt-0.5 text-[11.5px] text-ink-3">{viewer.business_number ?? '사업자번호 미등록'}</div>
                  </div>
                  <Badge tone={viewer.is_permanently_banned ? 'danger' : viewer.dealer_status === 'approved' ? 'ok' : viewer.dealer_status === 'pending' ? 'warn' : 'muted'}>
                    {viewer.is_permanently_banned ? '영구 정지' : DEALER_STATUS_LABEL[viewer.dealer_status]}
                  </Badge>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-surface-2 py-3">
                    <div className="text-[10px] font-bold text-ink-3">평점</div>
                    <div className="font-mono text-[15px] font-bold text-ink">★ {formatRating(viewer.rating)}</div>
                  </div>
                  <div className="rounded-xl bg-surface-2 py-3">
                    <div className="text-[10px] font-bold text-ink-3">낙찰</div>
                    <div className="font-mono text-[15px] font-bold text-ink">{viewer.total_awards}</div>
                  </div>
                  <div className="rounded-xl bg-surface-2 py-3">
                    <div className="text-[10px] font-bold text-ink-3">성사율</div>
                    <div className="font-mono text-[15px] font-bold text-orange">{formatRate(viewer.success_rate)}</div>
                  </div>
                </div>

                <div className="mt-4">
                  {approved ? (
                    <Link href="/partner/hall" className="btn btn-primary w-full">경매장 입장</Link>
                  ) : (
                    <p className="rounded-lg bg-warn/10 px-3 py-2 text-[11.5px] font-semibold text-warn">
                      {viewer.dealer_status === 'pending' ? '입점 심사가 진행 중입니다.' : '입점이 승인되어야 입찰할 수 있습니다.'}
                    </p>
                  )}
                </div>
              </div>
            ) : viewer ? (
              <div className="lux-card p-5">
                <div className="kicker mb-1 text-orange">NEXT STEP</div>
                <div className="text-[16px] font-extrabold text-ink">사업자 딜러 입점 신청</div>
                <p className="mt-1.5 text-[12px] leading-relaxed text-ink-2">
                  사업자등록증과 매장 사진을 준비해 주세요. 영업일 1~2일 내 심사 결과를 안내합니다.
                </p>
                <Link href="/partner/apply" className="btn btn-primary mt-4 w-full">입점 신청하기</Link>
              </div>
            ) : (
              <div className="lux-card p-5">
                <div className="kicker mb-1 text-orange">DEALER LOGIN</div>
                <div className="text-[16px] font-extrabold text-ink">이미 사업자 딜러이신가요?</div>
                <p className="mt-1.5 text-[12px] leading-relaxed text-ink-2">
                  승인된 계정으로 로그인하면 실시간 매입 경매장이 열립니다.
                </p>
                <Link href="/partner/login" className="btn btn-dark mt-4 w-full">딜러 로그인</Link>
                <p className="mt-3 text-[11px] leading-relaxed text-ink-3">
                  처음이신가요? 회원가입 후 입점 신청을 진행해 주세요.
                </p>
              </div>
            )}

            <Notice tone="muted" title="수수료 안내">
              성사된 거래에 한해 낙찰 금액의 일정 비율을 수수료로 정산합니다. 세부 요율은 입점 승인 시 안내드립니다.
            </Notice>
          </aside>
        </div>
      </div>
    </div>
  );
}
