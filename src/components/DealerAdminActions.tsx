'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

async function patchDealer(dealerId: string, action: string, reason?: string) {
  const response = await fetch(`/api/admin/dealers/${dealerId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, reason })
  });
  const payload = (await response.json()) as { ok?: boolean; error?: string };
  if (!response.ok || !payload.ok) {
    throw new Error(payload.error ?? '처리에 실패했습니다.');
  }
}

export function DealerReviewActions({ dealerId }: { dealerId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<'approve' | 'reject' | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function review(action: 'approve' | 'reject') {
    let reason = '';
    if (action === 'reject') {
      const input = window.prompt('반려 사유를 입력해 주세요. (신청자에게 안내됩니다)');
      if (input === null) return;
      if (!input.trim()) {
        setError('반려 사유를 입력해야 합니다.');
        return;
      }
      reason = input.trim();
    } else if (!window.confirm('입점을 승인할까요? 승인 즉시 경매장 입찰이 가능해집니다.')) {
      return;
    }

    setBusy(action);
    setError(null);
    try {
      await patchDealer(dealerId, action, reason);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '처리에 실패했습니다.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <div className="flex gap-2">
        <button type="button" onClick={() => review('approve')} disabled={busy !== null} className="btn btn-primary btn-sm flex-1">
          {busy === 'approve' ? '승인 중…' : '입점 승인'}
        </button>
        <button type="button" onClick={() => review('reject')} disabled={busy !== null} className="btn btn-danger btn-sm flex-1">
          {busy === 'reject' ? '반려 중…' : '반려'}
        </button>
      </div>
      {error ? <p className="mt-2 text-[11.5px] font-semibold text-danger">{error}</p> : null}
    </div>
  );
}

export function DealerBanActions({ dealerId, banned }: { dealerId: string; banned: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    let reason = '';
    if (!banned) {
      const input = window.prompt('영구 정지 사유를 입력해 주세요. (딜러에게 안내됩니다)', '거래 성사율 30% 미만');
      if (input === null) return;
      if (!input.trim()) {
        setError('정지 사유를 입력해야 합니다.');
        return;
      }
      reason = input.trim();
    } else if (!window.confirm('영구 정지를 해제할까요? 해제 즉시 입찰이 다시 가능해집니다.')) {
      return;
    }

    setBusy(true);
    setError(null);
    try {
      await patchDealer(dealerId, banned ? 'unban' : 'ban', reason);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '처리에 실패했습니다.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={toggle}
        disabled={busy}
        className={banned ? 'btn btn-outline btn-sm' : 'btn btn-danger btn-sm'}
      >
        {busy ? '처리 중…' : banned ? '정지 해제' : '영구 정지'}
      </button>
      {error ? <p className="mt-2 text-[11.5px] font-semibold text-danger">{error}</p> : null}
    </div>
  );
}
