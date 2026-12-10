import type { Metadata } from 'next';
import Link from 'next/link';
import { DisputeActions } from '@/components/DisputeActions';
import { Badge, Card, EmptyState, SectionHeading } from '@/components/ui';
import {
  DISPUTE_CATEGORY_LABEL,
  DISPUTE_STATUS_LABEL
} from '@/lib/constants';
import { formatDateTime } from '@/lib/format';
import { requireAdmin } from '@/lib/auth';
import { getDisputes } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: '신고 · 분쟁 관리'
};

const STATUS_TONE = {
  open: 'orange',
  reviewing: 'warn',
  resolved: 'ok',
  dismissed: 'muted'
} as const;

export default async function AdminDisputesPage() {
  await requireAdmin();
  const disputes = await getDisputes();

  const open = disputes.filter((dispute) => dispute.status === 'open');
  const reviewing = disputes.filter((dispute) => dispute.status === 'reviewing');
  const closed = disputes.filter((dispute) => dispute.status === 'resolved' || dispute.status === 'dismissed');

  return (
    <div className="shell py-8 sm:py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="kicker mb-2 text-orange">DISPUTES</div>
          <h1 className="text-[26px] font-extrabold tracking-tight text-ink sm:text-[30px]">신고 · 분쟁 관리</h1>
          <p className="mt-2 max-w-2xl text-[12.5px] leading-relaxed text-ink-2">
            감가 분쟁, 거래 불이행, 정산 지연, 가품 의심 신고를 확인하고 처리 상태를 기록합니다.
            처리 메모는 양측에 안내됩니다.
          </p>
        </div>
        <Link href="/admin" className="btn btn-outline btn-sm">대시보드</Link>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <div className="lux-card px-4 py-4">
          <div className="text-[11px] font-bold text-ink-3">신규 접수</div>
          <div className="stat-value mt-2 text-orange">{open.length}</div>
        </div>
        <div className="lux-card px-4 py-4">
          <div className="text-[11px] font-bold text-ink-3">조사 중</div>
          <div className="stat-value mt-2 text-warn">{reviewing.length}</div>
        </div>
        <div className="lux-card px-4 py-4">
          <div className="text-[11px] font-bold text-ink-3">처리 완료</div>
          <div className="stat-value mt-2 text-ok">{closed.length}</div>
        </div>
      </div>

      <div className="mt-8">
        <SectionHeading title="접수된 분쟁" description={`${disputes.length}건`} />

        {disputes.length === 0 ? (
          <EmptyState title="접수된 신고가 없습니다" description="거래 분쟁이 발생하면 이곳에서 처리합니다." />
        ) : (
          <div className="space-y-3">
            {disputes.map((dispute) => (
              <Card key={dispute.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={STATUS_TONE[dispute.status]}>{DISPUTE_STATUS_LABEL[dispute.status]}</Badge>
                      <Badge tone="muted">{DISPUTE_CATEGORY_LABEL[dispute.category]}</Badge>
                    </div>
                    <div className="mt-2 text-[15px] font-extrabold text-ink">{dispute.title}</div>
                    <div className="mt-1 text-[11.5px] text-ink-3">
                      {dispute.reporter?.display_name ?? '신고자'} → {dispute.target?.display_name ?? '대상'} ·{' '}
                      {formatDateTime(dispute.created_at)}
                      {dispute.auction_id ? ` · 경매 ${dispute.auction_id.slice(0, 8)}` : ''}
                    </div>
                  </div>
                </div>

                <p className="mt-3 rounded-xl bg-surface-2/60 p-3 text-[12px] leading-relaxed text-ink-2">
                  {dispute.description}
                </p>

                {dispute.resolution_note ? (
                  <p className="mt-2 text-[11.5px] text-ink-3">처리 메모 · {dispute.resolution_note}</p>
                ) : null}

                <DisputeActions
                  disputeId={dispute.id}
                  status={dispute.status}
                  resolutionNote={dispute.resolution_note}
                />
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
