'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { hasSupabase } from '@/lib/env';
import { formatRate, formatRating, formatKrw } from '@/lib/format';

export interface BidCompareRow {
  id: string;
  dealerName: string;
  amountKrw: number;
  rating: number;
  successRate: number;
  memo: string | null;
  submittedAt: string;
}

export function AwardPanel({
  auctionId,
  bids,
  awardedBidId,
  ended
}: {
  auctionId: string;
  bids: BidCompareRow[];
  awardedBidId: string | null;
  ended: boolean;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<string | null>(awardedBidId);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  async function award(bid: BidCompareRow) {
    if (awardedBidId) return;
    if (!window.confirm(`${bid.dealerName} · ${formatKrw(bid.amountKrw)}에 낙찰자를 확정할까요?\n확정 후에는 다른 딜러로 변경할 수 없습니다.`)) {
      return;
    }

    if (!hasSupabase) {
      setSelected(bid.id);
      setNote('데모 모드입니다. Supabase 연결 후 실제 낙찰 처리됩니다.');
      return;
    }

    setBusyId(bid.id);
    setError(null);
    setNote(null);
    try {
      const response = await fetch(`/api/auctions/${auctionId}/award`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bidId: bid.id })
      });
      const payload = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !payload.ok) throw new Error(payload.error ?? '낙찰자 선택에 실패했습니다.');
      setSelected(bid.id);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '낙찰자 선택에 실패했습니다.');
    } finally {
      setBusyId(null);
    }
  }

  if (bids.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-gold/35 bg-surface-2/50 px-4 py-8 text-center text-[12.5px] text-ink-2">
        아직 도착한 딜러 견적이 없습니다. 경매가 진행되면 이곳에서 비교할 수 있습니다.
      </div>
    );
  }

  return (
    <div>
      <div className="space-y-2">
        {bids.map((bid, index) => {
          const isSelected = selected === bid.id;
          const isBest = index === 0;
          return (
            <div
              key={bid.id}
              className={cn(
                'rounded-xl border p-4 transition',
                isSelected ? 'border-orange bg-orange/5' : 'border-gold/25 bg-surface'
              )}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[14px] font-extrabold text-ink">{bid.dealerName}</span>
                    {isBest && !awardedBidId ? <span className="badge badge-orange">최고가</span> : null}
                    {isSelected ? <span className="badge badge-ok">낙찰</span> : null}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[11.5px] text-ink-2">
                    <span>★ {formatRating(bid.rating)}</span>
                    <span className="text-ink-3">·</span>
                    <span>성사율 {formatRate(bid.successRate)}</span>
                  </div>
                  {bid.memo ? <div className="mt-1.5 text-[11.5px] text-ink-2">“{bid.memo}”</div> : null}
                </div>

                <div className="text-right">
                  <div className="font-mono text-[17px] font-bold text-orange">{formatKrw(bid.amountKrw)}</div>
                  {!awardedBidId ? (
                    <button
                      type="button"
                      onClick={() => award(bid)}
                      disabled={busyId !== null}
                      className={cn('btn btn-sm mt-2', isSelected ? 'btn-outline' : 'btn-dark')}
                    >
                      {busyId === bid.id ? '처리 중…' : isSelected ? '선택됨' : '이 딜러 선택'}
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {awardedBidId ? (
        <p className="mt-3 text-[11.5px] text-ink-3">낙찰자가 확정되었습니다. 현장 검수 후 감가 요청이 오면 승인 여부를 선택할 수 있습니다.</p>
      ) : ended ? (
        <p className="mt-3 text-[11.5px] text-warn">경매가 마감되었습니다. 견적을 비교해 낙찰자를 선택해 주세요.</p>
      ) : null}

      {note ? <p className="mt-3 rounded-lg bg-warn/10 px-3 py-2 text-[12px] font-semibold text-warn">{note}</p> : null}
      {error ? <p className="mt-3 rounded-lg bg-danger/10 px-3 py-2 text-[12px] font-semibold text-danger">{error}</p> : null}
    </div>
  );
}
