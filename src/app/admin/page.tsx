import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge, Card, EmptyState, SectionHeading, Stat } from '@/components/ui';
import { DISPUTE_CATEGORY_LABEL, DISPUTE_STATUS_LABEL, MIN_SUCCESS_RATE } from '@/lib/constants';
import { formatDate, formatRate, num } from '@/lib/format';
import { requireAdmin } from '@/lib/auth';
import { getAdminOverview, getDealerApplications, getDealerMonitor, getDisputes } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: '운영 대시보드'
};

export default async function AdminHomePage() {
  const admin = await requireAdmin();
  const [overview, applications, monitor, disputes] = await Promise.all([
    getAdminOverview(),
    getDealerApplications(),
    getDealerMonitor(),
    getDisputes()
  ]);

  const atRisk = monitor.filter(
    (dealer) => dealer.total_awards >= 3 && num(dealer.success_rate) < MIN_SUCCESS_RATE && !dealer.is_permanently_banned
  );
  const banned = monitor.filter((dealer) => dealer.is_permanently_banned);
  const openDisputes = disputes.filter((dispute) => dispute.status === 'open' || dispute.status === 'reviewing');

  return (
    <div className="shell py-8 sm:py-10">
      <div className="mb-6">
        <div className="kicker mb-2 text-orange">OPERATIONS</div>
        <h1 className="text-[26px] font-extrabold tracking-tight text-ink sm:text-[30px]">보다 운영 대시보드</h1>
        <p className="mt-2 text-[12.5px] text-ink-2">
          {admin.display_name} · 오늘 처리할 일과 위험 신호를 한눈에 확인하세요.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <Stat label="입점 심사 대기" value={overview.pendingDealers} hint="승인/반려 필요" tone="orange" />
        <Stat label="영구 정지 딜러" value={overview.bannedDealers} hint={`성사율 ${MIN_SUCCESS_RATE}% 미만 포함`} tone="danger" />
        <Stat label="진행 중 경매" value={overview.liveAuctions} hint={`오늘 입찰 ${overview.bidsToday}건`} />
        <Stat label="열린 분쟁" value={overview.openDisputes} hint={`전체 ${disputes.length}건`} tone={overview.openDisputes > 0 ? 'danger' : 'default'} />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <Stat label="승인 딜러" value={overview.approvedDealers} hint="입찰 가능" />
        <Stat label="거래 완료" value={overview.completedAuctions} hint="누적" />
        <Stat label="심사 대기 목록" value={applications.length} hint="서류 확인" />
        <Stat label="성사율 경고" value={atRisk.length} hint="수동 정지 검토" />
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Link href="/admin/dealers" className="lux-card group p-4 transition hover:border-gold/60">
          <div className="flex items-center justify-between">
            <span className="text-[13.5px] font-extrabold text-ink">딜러 심사 · 제재</span>
            <span className="text-orange">→</span>
          </div>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink-2">
            사업자등록증·매장·SNS 확인 후 승인. 성사율 미달 딜러 수동 정지.
          </p>
        </Link>
        <Link href="/admin/disputes" className="lux-card group p-4 transition hover:border-gold/60">
          <div className="flex items-center justify-between">
            <span className="text-[13.5px] font-extrabold text-ink">신고 · 분쟁</span>
            <span className="text-orange">→</span>
          </div>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink-2">
            감가 분쟁, 거래 불이행, 가품 의심 신고를 조사하고 처리합니다.
          </p>
        </Link>
        <Link href="/admin/dealers#monitor" className="lux-card group p-4 transition hover:border-gold/60">
          <div className="flex items-center justify-between">
            <span className="text-[13.5px] font-extrabold text-ink">성사율 모니터</span>
            <span className="text-orange">→</span>
          </div>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink-2">
            낙찰 3건 이상 · 성사율 {MIN_SUCCESS_RATE}% 미만 자동 정지 현황.
          </p>
        </Link>
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        <div>
          <SectionHeading
            title="입점 심사 대기"
            description={`${applications.length}건`}
            action={<Link href="/admin/dealers" className="text-[12px] font-bold text-orange">전체 심사 →</Link>}
          />
          {applications.length === 0 ? (
            <EmptyState title="심사 대기 없음" description="새 신청이 들어오면 이곳에 표시됩니다." />
          ) : (
            <div className="space-y-2">
              {applications.slice(0, 4).map((dealer) => (
                <Card key={dealer.id} className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <div className="truncate text-[13.5px] font-extrabold text-ink">
                      {dealer.business_name ?? dealer.display_name}
                    </div>
                    <div className="mt-0.5 text-[11.5px] text-ink-3">
                      {dealer.business_number ?? '사업자번호 미등록'} · 신청 {formatDate(dealer.applied_at ?? dealer.created_at)}
                    </div>
                  </div>
                  <Badge tone="warn">심사 대기</Badge>
                </Card>
              ))}
            </div>
          )}
        </div>

        <div>
          <SectionHeading
            title="성사율 경고 딜러"
            description={`${atRisk.length}건`}
            action={<Link href="/admin/dealers#monitor" className="text-[12px] font-bold text-orange">모니터 →</Link>}
          />
          {atRisk.length === 0 ? (
            <EmptyState title="위험 딜러 없음" description="모든 딜러가 기준 이상을 유지하고 있습니다." />
          ) : (
            <div className="space-y-2">
              {atRisk.map((dealer) => (
                <Card key={dealer.id} className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <div className="truncate text-[13.5px] font-extrabold text-ink">
                      {dealer.business_name ?? dealer.display_name}
                    </div>
                    <div className="mt-0.5 text-[11.5px] text-ink-3">
                      낙찰 {dealer.total_awards} · 완료 {dealer.completed_deals}
                    </div>
                  </div>
                  <span className="font-mono text-[14px] font-bold text-danger">{formatRate(dealer.success_rate)}</span>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="mt-8">
        <SectionHeading
          title="최근 신고 · 분쟁"
          description={`열린 ${openDisputes.length}건`}
          action={<Link href="/admin/disputes" className="text-[12px] font-bold text-orange">전체 보기 →</Link>}
        />
        {disputes.length === 0 ? (
          <EmptyState title="접수된 분쟁 없음" description="거래가 원만하게 끝나고 있습니다." />
        ) : (
          <Card className="p-0">
            {disputes.slice(0, 5).map((dispute) => (
              <div key={dispute.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-gold/15 px-4 py-3 last:border-b-0">
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-bold text-ink">{dispute.title}</div>
                  <div className="mt-0.5 text-[11px] text-ink-3">
                    {DISPUTE_CATEGORY_LABEL[dispute.category]} · {formatDate(dispute.created_at)} ·{' '}
                    {dispute.reporter?.display_name ?? '신고자'} → {dispute.target?.display_name ?? '대상'}
                  </div>
                </div>
                <Badge tone={dispute.status === 'open' ? 'orange' : dispute.status === 'reviewing' ? 'warn' : 'muted'}>
                  {DISPUTE_STATUS_LABEL[dispute.status]}
                </Badge>
              </div>
            ))}
          </Card>
        )}
      </div>

      {banned.length > 0 ? (
        <div className="mt-8">
          <SectionHeading title="영구 정지 딜러" description={`${banned.length}명`} />
          <Card className="p-0">
            {banned.map((dealer) => (
              <div key={dealer.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-gold/15 px-4 py-3 last:border-b-0">
                <div>
                  <div className="text-[13px] font-bold text-ink">{dealer.business_name ?? dealer.display_name}</div>
                  <div className="mt-0.5 text-[11px] text-ink-3">{dealer.banned_reason ?? '사유 미기재'}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[12.5px] font-bold text-danger">{formatRate(dealer.success_rate)}</span>
                  <Badge tone="danger">영구 정지</Badge>
                </div>
              </div>
            ))}
          </Card>
        </div>
      ) : null}
    </div>
  );
}
