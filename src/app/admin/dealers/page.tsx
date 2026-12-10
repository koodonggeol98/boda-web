import type { Metadata } from 'next';
import Link from 'next/link';
import { DealerBanActions, DealerReviewActions } from '@/components/DealerAdminActions';
import { Badge, Card, EmptyState, ProgressBar, SectionHeading } from '@/components/ui';
import { DEALER_STATUS_LABEL, MIN_AWARDS_FOR_BAN, MIN_SUCCESS_RATE } from '@/lib/constants';
import { formatDate, formatDateTime, formatRate, formatRating, num } from '@/lib/format';
import { requireAdmin } from '@/lib/auth';
import { getDealerApplications, getDealerMonitor, getSignedDocUrls } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: '딜러 심사 · 제재'
};

export default async function AdminDealersPage() {
  await requireAdmin();

  const [applications, monitor] = await Promise.all([getDealerApplications(), getDealerMonitor()]);
  const docs = applications.flatMap((dealer) => dealer.store_photos ?? []);
  const signedUrls = await getSignedDocUrls(docs);

  const approved = monitor.filter((dealer) => dealer.dealer_status === 'approved');
  const banned = monitor.filter((dealer) => dealer.is_permanently_banned);
  const pending = applications;

  return (
    <div className="shell py-8 sm:py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="kicker mb-2 text-orange">DEALER REVIEW</div>
          <h1 className="text-[26px] font-extrabold tracking-tight text-ink sm:text-[30px]">딜러 입점 심사 · 제재</h1>
          <p className="mt-2 max-w-2xl text-[12.5px] leading-relaxed text-ink-2">
            사업자등록증·매장 사진·SNS/쇼핑몰을 확인한 뒤 승인합니다. 성사율이 {MIN_SUCCESS_RATE}% 미만(낙찰{' '}
            {MIN_AWARDS_FOR_BAN}건 이상)이면 자동 영구 정지되며, 필요 시 수동으로도 정지할 수 있습니다.
          </p>
        </div>
        <Link href="/admin" className="btn btn-outline btn-sm">대시보드</Link>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <div className="lux-card px-4 py-4">
          <div className="text-[11px] font-bold text-ink-3">심사 대기</div>
          <div className="stat-value mt-2 text-warn">{pending.length}</div>
        </div>
        <div className="lux-card px-4 py-4">
          <div className="text-[11px] font-bold text-ink-3">승인 딜러</div>
          <div className="stat-value mt-2">{approved.length}</div>
        </div>
        <div className="lux-card px-4 py-4">
          <div className="text-[11px] font-bold text-ink-3">영구 정지</div>
          <div className="stat-value mt-2 text-danger">{banned.length}</div>
        </div>
      </div>

      <div className="mt-8">
        <SectionHeading title="입점 심사 대기" description="서류를 확인하고 승인 또는 반려하세요." />
        {pending.length === 0 ? (
          <EmptyState title="심사 대기 없음" description="새 딜러 신청이 들어오면 이곳에 표시됩니다." />
        ) : (
          <div className="space-y-3">
            {pending.map((dealer) => (
              <Card key={dealer.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[16px] font-extrabold text-ink">{dealer.business_name ?? dealer.display_name}</span>
                      <Badge tone="warn">심사 대기</Badge>
                    </div>
                    <div className="mt-1 text-[11.5px] text-ink-3">
                      {dealer.business_number ?? '사업자번호 미등록'} · 대표 {dealer.representative_name ?? '—'}
                    </div>
                  </div>
                  <div className="text-[11px] text-ink-3">신청 {formatDateTime(dealer.applied_at ?? dealer.created_at)}</div>
                </div>

                <dl className="mt-3 grid gap-2 text-[12px] sm:grid-cols-2">
                  <div className="rounded-lg bg-surface-2/60 px-3 py-2">
                    <dt className="text-[10.5px] font-bold text-ink-3">매장 주소</dt>
                    <dd className="mt-0.5 text-ink">{dealer.store_address ?? '—'}</dd>
                  </div>
                  <div className="rounded-lg bg-surface-2/60 px-3 py-2">
                    <dt className="text-[10.5px] font-bold text-ink-3">연락처 / 이메일</dt>
                    <dd className="mt-0.5 text-ink">{dealer.phone ?? '—'} · {dealer.email ?? '—'}</dd>
                  </div>
                  <div className="rounded-lg bg-surface-2/60 px-3 py-2">
                    <dt className="text-[10.5px] font-bold text-ink-3">SNS</dt>
                    <dd className="mt-0.5 truncate text-ink">
                      {dealer.sns_url ? (
                        <a href={dealer.sns_url} target="_blank" rel="noreferrer" className="text-orange underline-offset-4 hover:underline">
                          {dealer.sns_url}
                        </a>
                      ) : '—'}
                    </dd>
                  </div>
                  <div className="rounded-lg bg-surface-2/60 px-3 py-2">
                    <dt className="text-[10.5px] font-bold text-ink-3">쇼핑몰</dt>
                    <dd className="mt-0.5 truncate text-ink">
                      {dealer.shop_url ? (
                        <a href={dealer.shop_url} target="_blank" rel="noreferrer" className="text-orange underline-offset-4 hover:underline">
                          {dealer.shop_url}
                        </a>
                      ) : '—'}
                    </dd>
                  </div>
                </dl>

                <div className="mt-3">
                  <div className="text-[10.5px] font-bold text-ink-3">제출 서류</div>
                  {dealer.store_photos && dealer.store_photos.length > 0 ? (
                    <ul className="mt-1.5 flex flex-wrap gap-2">
                      {dealer.store_photos.map((path) => (
                        <li key={path}>
                          <a
                            href={signedUrls[path] ?? '#'}
                            target="_blank"
                            rel="noreferrer"
                            className="chip text-[11px]"
                          >
                            📎 {path.split('/').pop()}
                          </a>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1 text-[11.5px] text-ink-3">첨부된 서류가 없습니다. 반려 후 재제출을 요청하세요.</p>
                  )}
                </div>

                <div className="mt-4 max-w-md">
                  <DealerReviewActions dealerId={dealer.id} />
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <div id="monitor" className="mt-10 scroll-mt-24">
        <SectionHeading
          title="성사율 모니터 · 영구 정지"
          description={`낙찰 ${MIN_AWARDS_FOR_BAN}건 이상 · 성사율 ${MIN_SUCCESS_RATE}% 미만은 자동 정지됩니다.`}
        />

        {monitor.length === 0 ? (
          <EmptyState title="등록된 딜러가 없습니다" description="입점 승인 후 이곳에서 성과를 추적합니다." />
        ) : (
          <Card className="p-0">
            <div className="hidden grid-cols-[1.4fr_0.8fr_0.8fr_1.1fr_0.8fr] gap-3 border-b border-gold/20 px-4 py-2.5 text-[10.5px] font-bold text-ink-3 lg:grid">
              <span>딜러</span>
              <span className="text-right">낙찰 / 완료</span>
              <span className="text-right">성사율</span>
              <span>상태</span>
              <span className="text-right">제재</span>
            </div>

            {monitor.map((dealer) => {
              const rate = num(dealer.success_rate);
              const statusTone = dealer.is_permanently_banned || dealer.dealer_status === 'suspended'
                ? 'danger'
                : dealer.dealer_status === 'approved'
                  ? 'ok'
                  : dealer.dealer_status === 'pending'
                    ? 'warn'
                    : 'muted';

              return (
                <div
                  key={dealer.id}
                  className="flex flex-col gap-3 border-b border-gold/15 px-4 py-3.5 last:border-b-0 lg:grid lg:grid-cols-[1.4fr_0.8fr_0.8fr_1.1fr_0.8fr] lg:items-center"
                >
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-bold text-ink">{dealer.business_name ?? dealer.display_name}</div>
                    <div className="mt-0.5 text-[11px] text-ink-3">
                      {dealer.business_number ?? '사업자번호 미등록'} · ★ {formatRating(dealer.rating)} · 가입 {formatDate(dealer.created_at)}
                    </div>
                  </div>

                  <div className="text-left text-[12px] text-ink-2 lg:text-right">
                    <span className="font-mono font-bold text-ink">{dealer.total_awards}</span> / {dealer.completed_deals}
                  </div>

                  <div className="lg:text-right">
                    <div className="flex items-center gap-2 lg:justify-end">
                      <span
                        className={
                          rate < MIN_SUCCESS_RATE && dealer.total_awards >= MIN_AWARDS_FOR_BAN
                            ? 'font-mono text-[13px] font-bold text-danger'
                            : 'font-mono text-[13px] font-bold text-ink'
                        }
                      >
                        {formatRate(rate)}
                      </span>
                    </div>
                    <div className="mt-1 lg:w-32">
                      <ProgressBar value={rate} tone={rate < MIN_SUCCESS_RATE ? 'danger' : rate < 50 ? 'warn' : 'ok'} />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={statusTone}>{DEALER_STATUS_LABEL[dealer.dealer_status]}</Badge>
                    {dealer.is_permanently_banned ? <Badge tone="danger">영구 정지</Badge> : null}
                    {dealer.banned_reason ? (
                      <span className="text-[10.5px] text-ink-3">{dealer.banned_reason}</span>
                    ) : null}
                  </div>

                  <div className="lg:text-right">
                    <DealerBanActions dealerId={dealer.id} banned={dealer.is_permanently_banned} />
                  </div>
                </div>
              );
            })}
          </Card>
        )}
      </div>
    </div>
  );
}
