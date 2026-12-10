'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { formatKrw, manToKrw } from '@/lib/format';

interface BidFormProps {
  auctionId: string;
  guidePriceKrw?: number | null;
  myBid?: { amount_krw: number; memo: string | null } | null;
  disabled?: boolean;
  disabledReason?: string;
}

export function BidForm({ auctionId, guidePriceKrw, myBid, disabled = false, disabledReason }: BidFormProps) {
  const router = useRouter();
  const [amountMan, setAmountMan] = useState(myBid ? String(Math.round(myBid.amount_krw / 10_000)) : '');
  const [memo, setMemo] = useState(myBid?.memo ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const parsedMan = Number(amountMan.replace(/[^0-9]/g, ''));
  const amountKrw = Number.isFinite(parsedMan) && parsedMan > 0 ? manToKrw(parsedMan) : 0;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);

    if (amountKrw <= 0) {
      setError('입찰 금액을 입력해 주세요.');
      return;
    }

    setBusy(true);
    try {
      const response = await fetch(`/api/auctions/${auctionId}/bids`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amountKrw, memo: memo.trim() })
      });
      const payload = (await response.json()) as { ok?: boolean; error?: string; demo?: boolean; notice?: string };
      if (!response.ok || !payload.ok) {
        throw new Error(payload.error ?? '입찰에 실패했습니다.');
      }
      setMessage(payload.demo ? '데모 모드입니다. 실제 입찰은 저장되지 않았습니다.' : '입찰이 등록되었습니다. 마감 전까지 수정할 수 있습니다.');
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '입찰에 실패했습니다.');
    } finally {
      setBusy(false);
    }
  }

  if (disabled) {
    return (
      <div className="rounded-xl border border-gold/30 bg-surface-2/60 p-4 text-[12px] leading-relaxed text-ink-2">
        {disabledReason ?? '현재는 입찰할 수 없는 경매입니다.'}
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div>
        <label className="label" htmlFor="bid-amount">비공개 매입가 (만원)</label>
        <div className="relative">
          <input
            id="bid-amount"
            inputMode="numeric"
            className="field pr-12 font-mono text-[17px] font-bold"
            value={amountMan}
            onChange={(event) => setAmountMan(event.target.value.replace(/[^0-9]/g, ''))}
            placeholder={guidePriceKrw ? String(Math.round(guidePriceKrw / 10_000)) : '1750'}
            autoComplete="off"
          />
          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[12px] font-bold text-ink-3">만원</span>
        </div>
        <p className="mt-1.5 text-[11.5px] text-ink-3">
          {amountKrw > 0 ? `입찰가 ${formatKrw(amountKrw)}` : '다른 딜러의 입찰 금액은 공개되지 않습니다.'}
        </p>
      </div>

      <div>
        <label className="label" htmlFor="bid-memo">딜러 조건</label>
        <input
          id="bid-memo"
          className="field"
          value={memo}
          onChange={(event) => setMemo(event.target.value)}
          placeholder="예) 당일 출장 · 검수 후 즉시 송금"
          maxLength={120}
        />
      </div>

      {error ? <p className="rounded-lg bg-danger/10 px-3 py-2 text-[12px] font-semibold text-danger">{error}</p> : null}
      {message ? <p className="rounded-lg bg-ok/10 px-3 py-2 text-[12px] font-semibold text-ok">{message}</p> : null}

      <button type="submit" disabled={busy} className={cn('btn btn-primary w-full')}>
        {busy ? '제출 중…' : myBid ? '내 입찰 수정' : '비공개 입찰 제출'}
      </button>
      <p className="text-center text-[10.5px] text-ink-3">
        제출 즉시 판매자에게 전달되며, 마감 전까지 1회 입찰을 수정할 수 있습니다.
      </p>
    </form>
  );
}
