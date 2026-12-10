'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { hasSupabase } from '@/lib/env';
import { formatDateTime, formatKrw } from '@/lib/format';

export interface DepreciationItem {
  id: string;
  dealerName: string;
  reason: string;
  amountKrw: number;
  originalAmountKrw: number;
  requestedAt: string;
}

export function DepreciationActions({ requests }: { requests: DepreciationItem[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  async function respond(id: string, approve: boolean) {
    const label = approve ? '승인' : '거절';
    if (!window.confirm(`감가 요청을 ${label}할까요?${approve ? '\n승인하면 감가된 금액으로 거래가 확정됩니다.' : '\n거절하면 거래가 결렬됩니다.'}`)) {
      return;
    }
    if (!hasSupabase) {
      setNote('데모 모드입니다. Supabase 연결 후 실제 승인/거절이 처리됩니다.');
      return;
    }

    setBusyId(id);
    setError(null);
    setNote(null);
    try {
      const response = await fetch(`/api/depreciations/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ approve })
      });
      const payload = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !payload.ok) throw new Error(payload.error ?? '처리에 실패했습니다.');
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '처리에 실패했습니다.');
    } finally {
      setBusyId(null);
    }
  }

  if (requests.length === 0) {
    return <p className="text-[12.5px] text-ink-3">대기 중인 감가 요청이 없습니다.</p>;
  }

  return (
    <div className="space-y-3">
      {requests.map((request) => (
        <div key={request.id} className="rounded-xl border border-warn/30 bg-warn/5 p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="text-[13px] font-extrabold text-ink">{request.dealerName} · 감가 요청</div>
              <div className="mt-1 text-[11.5px] text-ink-3">{formatDateTime(request.requestedAt)}</div>
            </div>
            <span className="badge badge-warn">승인 대기</span>
          </div>

          <p className="mt-2 text-[12.5px] leading-relaxed text-ink-2">{request.reason}</p>

          <div className="mt-3 flex flex-wrap items-center gap-3 text-[12px]">
            <span className="text-ink-2">
              낙찰가 <strong className="font-mono text-ink">{formatKrw(request.originalAmountKrw)}</strong>
            </span>
            <span className="text-danger">− {formatKrw(request.amountKrw)}</span>
            <span className="text-ink-2">
              최종 <strong className="font-mono text-orange">{formatKrw(request.originalAmountKrw - request.amountKrw)}</strong>
            </span>
          </div>

          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => respond(request.id, true)} disabled={busyId !== null} className="btn btn-primary btn-sm flex-1">
              {busyId === request.id ? '처리 중…' : '승인'}
            </button>
            <button type="button" onClick={() => respond(request.id, false)} disabled={busyId !== null} className="btn btn-danger btn-sm flex-1">
              거절
            </button>
          </div>
        </div>
      ))}
      {note ? <p className="rounded-lg bg-warn/10 px-3 py-2 text-[12px] font-semibold text-warn">{note}</p> : null}
      {error ? <p className="rounded-lg bg-danger/10 px-3 py-2 text-[12px] font-semibold text-danger">{error}</p> : null}
    </div>
  );
}
