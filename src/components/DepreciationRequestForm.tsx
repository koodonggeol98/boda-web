'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { formatKrw } from '@/lib/format';

export function DepreciationRequestForm({
  auctionId,
  bidId,
  originalAmountKrw
}: {
  auctionId: string;
  bidId: string;
  originalAmountKrw: number;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [amountMan, setAmountMan] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const amountKrw = Number(amountMan.replace(/[^0-9]/g, '')) * 10_000;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!reason.trim()) {
      setError('감가 사유를 구체적으로 적어 주세요.');
      return;
    }
    if (amountKrw <= 0 || amountKrw >= originalAmountKrw) {
      setError('감가 금액은 낙찰가보다 작아야 합니다.');
      return;
    }

    setBusy(true);
    try {
      const response = await fetch(`/api/auctions/${auctionId}/depreciations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bidId, reason: reason.trim(), amountKrw })
      });
      const payload = (await response.json()) as { ok?: boolean; error?: string; demo?: boolean };
      if (!response.ok || !payload.ok) throw new Error(payload.error ?? '감가 요청에 실패했습니다.');
      setOpen(false);
      setReason('');
      setAmountMan('');
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '감가 요청에 실패했습니다.');
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn btn-outline btn-sm">
        감가 요청
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="mt-2 w-full rounded-xl border border-warn/30 bg-warn/5 p-3">
      <div className="text-[11.5px] font-bold text-ink">현장 검수 감가 요청</div>
      <textarea
        className="field mt-2 min-h-[70px] resize-y text-[12.5px]"
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        placeholder="예) 브레이슬릿 잠금부 내부 마모 확인 (사진 첨부)"
        maxLength={300}
      />
      <div className="mt-2 flex items-center gap-2">
        <input
          inputMode="numeric"
          className="field font-mono"
          value={amountMan}
          onChange={(event) => setAmountMan(event.target.value.replace(/[^0-9]/g, ''))}
          placeholder="감가 금액(만원)"
        />
        <span className="shrink-0 text-[11px] text-ink-3">{amountKrw > 0 ? formatKrw(amountKrw) : ''}</span>
      </div>
      {error ? <p className="mt-2 text-[11.5px] font-semibold text-danger">{error}</p> : null}
      <div className="mt-2 flex gap-2">
        <button type="submit" disabled={busy} className="btn btn-dark btn-sm flex-1">
          {busy ? '요청 중…' : '판매자에게 요청'}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost btn-sm">
          취소
        </button>
      </div>
      <p className="mt-2 text-[10.5px] leading-relaxed text-ink-3">
        판매자가 승인해야 거래가 확정됩니다. 허위 감가는 분쟁 신고 대상입니다.
      </p>
    </form>
  );
}
