'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { DISPUTE_CATEGORY_LABEL } from '@/lib/constants';
import type { DisputeCategory } from '@/lib/types';

const CATEGORIES: DisputeCategory[] = ['depreciation', 'no_show', 'payment', 'counterfeit', 'abuse', 'other'];

export function DisputeForm({
  auctionId,
  targetId,
  targetName
}: {
  auctionId: string;
  targetId: string;
  targetName: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<DisputeCategory>('depreciation');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!title.trim() || description.trim().length < 10) {
      setError('제목과 10자 이상의 상세 내용을 입력해 주세요.');
      return;
    }
    setBusy(true);
    try {
      const response = await fetch('/api/disputes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ auctionId, targetId, category, title: title.trim(), description: description.trim() })
      });
      const payload = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !payload.ok) throw new Error(payload.error ?? '신고 접수에 실패했습니다.');
      setDone(true);
      setOpen(false);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '신고 접수에 실패했습니다.');
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return <p className="text-[12px] font-semibold text-ok">신고가 접수되었습니다. 운영팀이 확인 후 안내드립니다.</p>;
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-[11.5px] font-semibold text-ink-3 underline underline-offset-4 hover:text-danger">
        {targetName} 신고하기
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="mt-2 rounded-xl border border-danger/25 bg-danger/5 p-3">
      <div className="text-[12px] font-bold text-ink">{targetName} 신고</div>
      <select
        value={category}
        onChange={(event) => setCategory(event.target.value as DisputeCategory)}
        className="field mt-2 py-1.5 text-[12px]"
        aria-label="신고 유형"
      >
        {CATEGORIES.map((value) => (
          <option key={value} value={value}>
            {DISPUTE_CATEGORY_LABEL[value]}
          </option>
        ))}
      </select>
      <input
        className="field mt-2 py-1.5 text-[12px]"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder="제목"
        maxLength={80}
      />
      <textarea
        className="field mt-2 min-h-[80px] resize-y text-[12px]"
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        placeholder="무슨 일이 있었는지 구체적으로 적어 주세요. (증빙은 운영팀이 별도 요청)"
        maxLength={1000}
      />
      {error ? <p className="mt-2 text-[11.5px] font-semibold text-danger">{error}</p> : null}
      <div className="mt-2 flex gap-2">
        <button type="submit" disabled={busy} className="btn btn-danger btn-sm flex-1">
          {busy ? '접수 중…' : '신고 접수'}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost btn-sm">
          취소
        </button>
      </div>
    </form>
  );
}
