'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Notice } from '@/components/ui';
import { hasSupabase } from '@/lib/env';
import { uploadDealerDocs } from '@/lib/upload';
import type { Profile } from '@/lib/types';

interface DealerApplyFormProps {
  viewer: Profile;
  defaultValues?: {
    businessName?: string | null;
    businessNumber?: string | null;
    representativeName?: string | null;
    storeAddress?: string | null;
    snsUrl?: string | null;
    shopUrl?: string | null;
  };
}

export function DealerApplyForm({ viewer, defaultValues }: DealerApplyFormProps) {
  const router = useRouter();
  const [businessName, setBusinessName] = useState(defaultValues?.businessName ?? '');
  const [businessNumber, setBusinessNumber] = useState(defaultValues?.businessNumber ?? '');
  const [representativeName, setRepresentativeName] = useState(defaultValues?.representativeName ?? '');
  const [storeAddress, setStoreAddress] = useState(defaultValues?.storeAddress ?? '');
  const [snsUrl, setSnsUrl] = useState(defaultValues?.snsUrl ?? '');
  const [shopUrl, setShopUrl] = useState(defaultValues?.shopUrl ?? '');
  const [files, setFiles] = useState<File[]>([]);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);

    if (!businessName.trim() || !businessNumber.trim() || !representativeName.trim()) {
      setError('상호, 사업자등록번호, 대표자명은 필수입니다.');
      return;
    }
    if (!agreed) {
      setError('입점 심사 및 제재 정책에 동의해 주세요.');
      return;
    }

    setBusy(true);
    try {
      let docs: string[] = [];
      if (hasSupabase && files.length > 0) {
        docs = await uploadDealerDocs(files, viewer.id);
      }

      const response = await fetch('/api/dealer/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessName: businessName.trim(),
          businessNumber: businessNumber.trim(),
          representativeName: representativeName.trim(),
          storeAddress: storeAddress.trim(),
          snsUrl: snsUrl.trim(),
          shopUrl: shopUrl.trim(),
          docs
        })
      });
      const payload = (await response.json()) as { ok?: boolean; error?: string; demo?: boolean };
      if (!response.ok || !payload.ok) throw new Error(payload.error ?? '신청에 실패했습니다.');

      setMessage(
        payload.demo
          ? '데모 모드입니다. 실제 신청은 저장되지 않았습니다.'
          : '입점 신청이 접수되었습니다. 영업일 기준 1~2일 내 심사 결과를 알려드립니다.'
      );
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '신청에 실패했습니다.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="lux-card p-5 sm:p-6">
      <h3 className="text-[17px] font-extrabold text-ink">사업자 딜러 입점 신청</h3>
      <p className="mt-1 text-[12.5px] leading-relaxed text-ink-2">
        사업자등록증, 매장 사진, SNS·쇼핑몰을 확인한 뒤 승인합니다. 승인 후에만 비공개 입찰에 참여할 수 있습니다.
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="business-name">상호 *</label>
          <input id="business-name" className="field" value={businessName} onChange={(event) => setBusinessName(event.target.value)} placeholder="청담 타임피스" />
        </div>
        <div>
          <label className="label" htmlFor="business-number">사업자등록번호 *</label>
          <input
            id="business-number"
            className="field font-mono"
            value={businessNumber}
            onChange={(event) => setBusinessNumber(event.target.value)}
            placeholder="211-88-40192"
            maxLength={14}
          />
        </div>
        <div>
          <label className="label" htmlFor="representative">대표자명 *</label>
          <input id="representative" className="field" value={representativeName} onChange={(event) => setRepresentativeName(event.target.value)} placeholder="박정호" />
        </div>
        <div>
          <label className="label" htmlFor="store-address">매장 주소</label>
          <input id="store-address" className="field" value={storeAddress} onChange={(event) => setStoreAddress(event.target.value)} placeholder="서울 강남구 청담동 96-12 1층" />
        </div>
        <div>
          <label className="label" htmlFor="sns">SNS</label>
          <input id="sns" className="field" value={snsUrl} onChange={(event) => setSnsUrl(event.target.value)} placeholder="https://instagram.com/..." />
        </div>
        <div>
          <label className="label" htmlFor="shop">쇼핑몰·스마트스토어</label>
          <input id="shop" className="field" value={shopUrl} onChange={(event) => setShopUrl(event.target.value)} placeholder="https://smartstore.naver.com/..." />
        </div>
      </div>

      <div className="mt-4">
        <label className="label" htmlFor="docs">증빙 서류 (사업자등록증 · 매장 사진)</label>
        <input
          id="docs"
          type="file"
          multiple
          accept="image/*,application/pdf"
          onChange={(event) => setFiles(Array.from(event.target.files ?? []).slice(0, 5))}
          className="block w-full cursor-pointer rounded-xl border border-gold/35 bg-surface px-3 py-2.5 text-[12px] text-ink-2 file:mr-3 file:rounded-lg file:border-0 file:bg-orange file:px-3 file:py-1.5 file:text-[11.5px] file:font-bold file:text-white"
        />
        <p className="mt-1.5 text-[11px] text-ink-3">
          서류는 비공개 버킷에 저장되며 관리자만 열람합니다. {files.length > 0 ? `${files.length}개 선택됨` : ''}
        </p>
      </div>

      <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-gold/25 bg-surface-2/60 p-3">
        <input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} className="mt-0.5 h-4 w-4 accent-[#E35D12]" />
        <span className="text-[11.5px] leading-relaxed text-ink-2">
          허위 매물·가품·연락 두절 등이 확인되면 즉시 제재되며, <strong className="text-ink">거래 성사율 30% 미만</strong>일 경우
          영구 입찰 정지될 수 있음에 동의합니다.
        </span>
      </label>

      {!hasSupabase ? (
        <div className="mt-4">
          <Notice tone="warn" title="데모 모드">Supabase 연결 전에는 서류 업로드·신청이 저장되지 않습니다.</Notice>
        </div>
      ) : null}

      {error ? <p className="mt-4 rounded-lg bg-danger/10 px-3 py-2 text-[12px] font-semibold text-danger">{error}</p> : null}
      {message ? <p className="mt-4 rounded-lg bg-ok/10 px-3 py-2 text-[12px] font-semibold text-ok">{message}</p> : null}

      <button type="submit" disabled={busy} className="btn btn-primary mt-5 w-full">
        {busy ? '제출 중…' : '입점 심사 신청하기'}
      </button>
    </form>
  );
}
