'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { DISPUTE_STATUS_LABEL } from '@/lib/constants';
import { hasSupabase } from '@/lib/env';
import type { DisputeStatus } from '@/lib/types';

const STATUSES: DisputeStatus[] = ['open', 'reviewing', 'resolved', 'dismissed'];

export function DisputeActions({
  disputeId,
  status,
  resolutionNote
}: {
  disputeId: string;
  status: DisputeStatus;
  resolutionNote: string | null;
}) {
  const router = useRouter();
  const [nextStatus, setNextStatus] = useState<DisputeStatus>(status);
  const [note, setNote] = useState(resolutionNote ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [demoNotice, setDemoNotice] = useState<string | null>(null);

  async function save() {
    setError(null);
    setSaved(false);
    setDemoNotice(null);

    if (!hasSupabase) {
      setDemoNotice('데모 모드입니다. Supabase 연결 후 저장됩니다.');
      return;
    }

    setBusy(true);
    try {
      const response = await fetch(`/api/admin/disputes/${disputeId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus, resolutionNote: note.trim() })
      });
      const payload = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !payload.ok) throw new Error(payload.error ?? '저장에 실패했습니다.');
      setSaved(true);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '저장에 실패했습니다.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-3 rounded-xl border border-gold/25 bg-surface-2/50 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={nextStatus}
          onChange={(event) => setNextStatus(event.target.value as DisputeStatus)}
          className="field max-w-[150px] py-1.5 text-[12px]"
          aria-label="분쟁 상태"
        >
          {STATUSES.map((value) => (
            <option key={value} value={value}>
              {DISPUTE_STATUS_LABEL[value]}
            </option>
          ))}
        </select>
        <input
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="처리 메모 (양측에 안내)"
          className="field flex-1 py-1.5 text-[12px]"
          maxLength={300}
        />
        <button type="button" onClick={save} disabled={busy} className="btn btn-dark btn-sm">
          {busy ? '저장 중…' : '저장'}
        </button>
      </div>
      {saved ? <p className="mt-2 text-[11px] font-semibold text-ok">저장되었습니다.</p> : null}
      {demoNotice ? <p className="mt-2 text-[11px] font-semibold text-warn">{demoNotice}</p> : null}
      {error ? <p className="mt-2 text-[11px] font-semibold text-danger">{error}</p> : null}
    </div>
  );
}
