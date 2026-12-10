'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { Badge, Notice } from '@/components/ui';
import { cn } from '@/lib/cn';
import {
  AUCTION_HOURS,
  CATEGORIES,
  CATEGORY_DESCRIPTION,
  CATEGORY_EMOJI,
  CATEGORY_LABEL,
  COMPONENT_OPTIONS,
  DEFECT_OPTIONS,
  MAX_AUCTION_HOURS,
  MAX_PHOTOS
} from '@/lib/constants';
import { hasSupabase } from '@/lib/env';
import { formatKrw, krwToMan, manToKrw } from '@/lib/format';
import { uploadAuctionPhotos } from '@/lib/upload';
import type { AnalyzeResult, AuctionCategory, Profile } from '@/lib/types';

interface PhotoItem {
  id: string;
  file: File | null;
  preview: string;
}

const STEP_LABELS = ['사진 촬영', 'AI 모델 인식', '구성품 · 상태', '경매 시작'];

const HOUR_HINT: Record<number, string> = {
  24: '빠른 처분 · 하루 안에 결정',
  48: '주말 포함 이틀',
  72: '여유 있는 비교',
  120: '최대 노출 · 최고가 기대 (추천)'
};

export function SellWizard({ viewer }: { viewer: Profile }) {
  const router = useRouter();

  const [step, setStep] = useState(1);
  const [category, setCategory] = useState<AuctionCategory>('watch');
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<AnalyzeResult | null>(null);
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [reference, setReference] = useState('');
  const [guideMan, setGuideMan] = useState('');
  const [condition, setCondition] = useState('');
  const [producedYear, setProducedYear] = useState('');
  const [components, setComponents] = useState<string[]>(['보증서', '정품 박스']);
  const [defects, setDefects] = useState<string[]>([]);
  const [hours, setHours] = useState(120);
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const guidePriceKrw = useMemo(() => {
    const man = Number(guideMan.replace(/[^0-9]/g, ''));
    return Number.isFinite(man) && man > 0 ? manToKrw(man) : null;
  }, [guideMan]);

  function toggle(value: string, list: string[], setter: (next: string[]) => void) {
    setter(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  }

  function addFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const room = MAX_PHOTOS - photos.length;
    if (room <= 0) {
      setError(`사진은 최대 ${MAX_PHOTOS}장까지 등록할 수 있습니다.`);
      return;
    }
    const accepted: PhotoItem[] = [];
    Array.from(fileList)
      .slice(0, room)
      .forEach((file) => {
        if (!file.type.startsWith('image/')) return;
        accepted.push({
          id: crypto.randomUUID(),
          file,
          preview: URL.createObjectURL(file)
        });
      });
    if (accepted.length === 0) {
      setError('이미지 파일(jpg, png, webp)만 등록할 수 있습니다.');
      return;
    }
    setError(null);
    setPhotos((prev) => [...prev, ...accepted]);
  }

  function removePhoto(id: string) {
    setPhotos((prev) => {
      const target = prev.find((photo) => photo.id === id);
      if (target?.file) URL.revokeObjectURL(target.preview);
      return prev.filter((photo) => photo.id !== id);
    });
  }

  function useSamplePhoto() {
    setCategory('watch');
    setPhotos((prev) =>
      prev.length > 0 ? prev : [{ id: 'demo-sample', file: null, preview: '/demo/submariner.png' }]
    );
    setError(null);
  }

  async function runAnalysis() {
    setAnalyzing(true);
    setError(null);

    try {
      const form = new FormData();
      const firstFile = photos.find((photo) => photo.file)?.file ?? null;
      if (firstFile) form.append('image', firstFile);
      form.append('category', category);
      if (condition.trim()) form.append('hint', condition.trim());

      const response = await fetch('/api/analyze-watch', { method: 'POST', body: form });
      const payload = (await response.json()) as { ok?: boolean; result?: AnalyzeResult; error?: string };

      if (!response.ok || !payload.result) {
        throw new Error(payload.error ?? 'AI 분석에 실패했습니다.');
      }

      const result = payload.result;
      setAnalysis(result);
      setBrand(result.brand);
      setModel(result.model);
      setReference(result.reference);
      if (result.estimatedPriceKrw) setGuideMan(String(krwToMan(result.estimatedPriceKrw)));
      if (result.condition) setCondition(result.condition);
      setStep(2);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'AI 분석에 실패했습니다.');
    } finally {
      setAnalyzing(false);
    }
  }

  function goNext(current: number) {
    setError(null);
    if (current === 1) {
      if (photos.length === 0) {
        setError('사진을 1장 이상 등록해 주세요. AI 가 브랜드와 모델을 인식합니다.');
        return;
      }
      setStep(2);
      return;
    }
    if (current === 2) {
      if (!brand.trim() || !model.trim()) {
        setError('브랜드와 모델명을 확인해 주세요.');
        return;
      }
      setStep(3);
      return;
    }
    if (current === 3) {
      setStep(4);
    }
  }

  async function submit() {
    setError(null);
    if (!brand.trim() || !model.trim()) {
      setError('브랜드와 모델명을 입력해 주세요.');
      setStep(2);
      return;
    }
    if (!agreed) {
      setError('경매 진행 조건에 동의해 주세요.');
      return;
    }

    setSubmitting(true);
    try {
      let photoPaths: string[] = [];

      if (hasSupabase) {
        const files = photos.map((photo) => photo.file).filter((file): file is File => Boolean(file));
        const uploaded = await uploadAuctionPhotos(files, viewer.id);
        const samples = photos.filter((photo) => !photo.file).map((photo) => photo.preview);
        photoPaths = [...uploaded, ...samples];
      } else {
        photoPaths = photos.map((photo) => photo.preview);
      }

      const response = await fetch('/api/auctions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          brand: brand.trim(),
          modelName: model.trim(),
          reference: reference.trim(),
          guidePriceKrw,
          components,
          defects,
          conditionNote: condition.trim(),
          producedYear: producedYear ? Number(producedYear) : null,
          photos: photoPaths,
          hours,
          aiAnalysis: analysis
        })
      });

      const payload = (await response.json()) as { ok?: boolean; error?: string; id?: string; demo?: boolean };

      if (!response.ok || !payload.ok) {
        throw new Error(payload.error ?? '경매 등록에 실패했습니다.');
      }

      if (payload.demo || !payload.id) {
        router.push('/my?demo=1');
      } else {
        router.push(`/my/${payload.id}`);
      }
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '경매 등록에 실패했습니다.');
    } finally {
      setSubmitting(false);
    }
  }

  const summaryPhoto = photos[0]?.preview ?? '';

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-4">
        <ol className="grid grid-cols-4 gap-1.5">
          {STEP_LABELS.map((label, index) => {
            const value = index + 1;
            const state = step === value ? 'now' : step > value ? 'done' : 'todo';
            return (
              <li
                key={label}
                className={cn(
                  'rounded-xl border px-2 py-2.5 text-center',
                  state === 'now' && 'border-orange bg-orange/10 text-orange',
                  state === 'done' && 'border-ok/30 bg-ok/10 text-ok',
                  state === 'todo' && 'border-gold/25 bg-surface text-ink-3'
                )}
              >
                <div className="font-mono text-[10px] font-bold">{state === 'done' ? '✓' : `0${value}`}</div>
                <div className="mt-0.5 text-[10.5px] font-bold leading-tight">{label}</div>
              </li>
            );
          })}
        </ol>

        {step === 1 ? (
          <section className="lux-card p-5 sm:p-6">
            <div className="mb-4">
              <h2 className="text-[18px] font-extrabold text-ink">1단계 · 아이템 사진을 찍어 주세요</h2>
              <p className="mt-1 text-[12.5px] leading-relaxed text-ink-2">
                정면 사진 한 장이면 AI 가 브랜드와 레퍼런스를 찾아 시세를 제안합니다. 측면·각인·보증서 사진을
                더하면 딜러 견적이 정확해집니다.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setCategory(value)}
                  className={cn('chip', category === value && 'chip-on')}
                >
                  <span>{CATEGORY_EMOJI[value]}</span>
                  {CATEGORY_LABEL[value]}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11.5px] text-ink-3">{CATEGORY_DESCRIPTION[category]}</p>

            <div className="mt-5">
              <div className="flex items-center justify-between">
                <span className="label mb-0">사진 ({photos.length}/{MAX_PHOTOS})</span>
                <button type="button" onClick={useSamplePhoto} className="text-[11.5px] font-bold text-orange underline-offset-4 hover:underline">
                  예시 사진으로 체험
                </button>
              </div>

              <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
                {photos.map((photo) => (
                  <div key={photo.id} className="relative aspect-square overflow-hidden rounded-xl border border-orange/60 bg-surface-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photo.preview} alt="등록한 사진" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removePhoto(photo.id)}
                      aria-label="사진 삭제"
                      className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-espresso/80 text-[11px] font-bold text-white"
                    >
                      ✕
                    </button>
                  </div>
                ))}

                {photos.length < MAX_PHOTOS ? (
                  <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-gold/40 bg-surface-2 text-center transition hover:border-orange/60">
                    <span className="text-lg text-orange">＋</span>
                    <span className="px-1 text-[10.5px] font-bold leading-tight text-ink-2">사진 추가</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(event) => {
                        addFiles(event.target.files);
                        event.target.value = '';
                      }}
                    />
                  </label>
                ) : null}
              </div>

              <p className="mt-2 text-[11px] leading-relaxed text-ink-3">
                촬영 팁 · 밝은 자연광, 단색 배경, 각인·레퍼런스가 보이도록 가까이. 장당 8MB 이하.
              </p>
            </div>

            {error ? (
              <p className="mt-4 rounded-lg bg-danger/10 px-3 py-2 text-[12px] font-semibold text-danger">{error}</p>
            ) : null}

            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" onClick={runAnalysis} disabled={analyzing} className="btn btn-primary flex-1 sm:flex-none">
                {analyzing ? '사진 분석 중…' : 'AI 로 분석하기'}
              </button>
              <button type="button" onClick={() => goNext(1)} className="btn btn-outline flex-1 sm:flex-none">
                직접 입력하고 넘어가기
              </button>
            </div>
          </section>
        ) : null}

        {step === 2 ? (
          <section className="lux-card p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-[18px] font-extrabold text-ink">2단계 · AI 인식 결과 확인</h2>
                <p className="mt-1 text-[12.5px] leading-relaxed text-ink-2">
                  AI 가 채운 값입니다. 실제 제품과 다르면 수정해 주세요. 정확할수록 딜러 견적이 좋아집니다.
                </p>
              </div>
              {analysis ? (
                <div className="flex items-center gap-1.5">
                  <Badge tone={analysis.source === 'openai' ? 'ok' : 'warn'}>
                    {analysis.source === 'openai' ? 'AI 인식' : '간이 분석'}
                  </Badge>
                  <Badge tone="muted">신뢰도 {Math.round(analysis.confidence * 100)}%</Badge>
                </div>
              ) : null}
            </div>

            {analysis?.note ? (
              <div className="mb-4">
                <Notice tone="warn" title="확인 필요">{analysis.note}</Notice>
              </div>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="brand">브랜드 *</label>
                <input id="brand" className="field" value={brand} onChange={(event) => setBrand(event.target.value)} placeholder="롤렉스" />
              </div>
              <div>
                <label className="label" htmlFor="reference">레퍼런스</label>
                <input id="reference" className="field" value={reference} onChange={(event) => setReference(event.target.value)} placeholder="126610LN" />
              </div>
              <div className="sm:col-span-2">
                <label className="label" htmlFor="model">모델명 *</label>
                <input id="model" className="field" value={model} onChange={(event) => setModel(event.target.value)} placeholder="서브마리너 데이트 41mm" />
              </div>
              <div>
                <label className="label" htmlFor="guide">희망 매입가 (만원)</label>
                <div className="relative">
                  <input
                    id="guide"
                    inputMode="numeric"
                    className="field pr-10 font-mono"
                    value={guideMan}
                    onChange={(event) => setGuideMan(event.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="1750"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11.5px] font-bold text-ink-3">만원</span>
                </div>
                <p className="mt-1.5 text-[11px] text-ink-3">비워 두면 딜러가 자유롭게 견적합니다. {guidePriceKrw ? formatKrw(guidePriceKrw) : ''}</p>
              </div>
              <div>
                <label className="label" htmlFor="year">제조 연도</label>
                <input
                  id="year"
                  inputMode="numeric"
                  maxLength={4}
                  className="field font-mono"
                  value={producedYear}
                  onChange={(event) => setProducedYear(event.target.value.replace(/[^0-9]/g, '').slice(0, 4))}
                  placeholder="2024"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="label" htmlFor="condition">상태 메모</label>
                <textarea
                  id="condition"
                  className="field min-h-[84px] resize-y"
                  value={condition}
                  onChange={(event) => setCondition(event.target.value)}
                  placeholder="생활 기스, 폴리싱 이력, 착용 횟수 등"
                />
              </div>
            </div>

            {analysis && analysis.checkpoints.length > 0 ? (
              <div className="mt-5 rounded-xl border border-gold/25 bg-surface-2/60 p-4">
                <div className="text-[11.5px] font-bold text-ink-2">AI 체크포인트</div>
                <ul className="mt-2 space-y-1.5">
                  {analysis.checkpoints.map((checkpoint) => (
                    <li key={checkpoint} className="flex gap-2 text-[12px] text-ink-2">
                      <span className="text-orange">·</span>
                      {checkpoint}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {error ? (
              <p className="mt-4 rounded-lg bg-danger/10 px-3 py-2 text-[12px] font-semibold text-danger">{error}</p>
            ) : null}

            <div className="mt-5 flex gap-2">
              <button type="button" onClick={() => setStep(1)} className="btn btn-outline flex-1 sm:flex-none">‹ 이전</button>
              <button type="button" onClick={() => goNext(2)} className="btn btn-primary flex-1">다음 · 구성품 확인</button>
            </div>
          </section>
        ) : null}

        {step === 3 ? (
          <section className="lux-card p-5 sm:p-6">
            <h2 className="text-[18px] font-extrabold text-ink">3단계 · 구성품과 하자</h2>
            <p className="mt-1 text-[12.5px] leading-relaxed text-ink-2">
              구성품이 많을수록, 하자를 미리 밝힐수록 분쟁 없이 거래가 끝납니다.
            </p>

            <div className="mt-5">
              <span className="label">구성품</span>
              <div className="flex flex-wrap gap-2">
                {COMPONENT_OPTIONS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => toggle(option, components, setComponents)}
                    className={cn('chip', components.includes(option) && 'chip-on')}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5">
              <span className="label">하자 · 이력 (해당 항목 모두 선택)</span>
              <div className="flex flex-wrap gap-2">
                {DEFECT_OPTIONS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => toggle(option, defects, setDefects)}
                    className={cn('chip', defects.includes(option) && 'chip-on')}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5">
              <label className="label" htmlFor="note">상세 설명</label>
              <textarea
                id="note"
                className="field min-h-[90px] resize-y"
                value={condition}
                onChange={(event) => setCondition(event.target.value)}
                placeholder="예) 2024년 백화점 구매, 착용 3회, 폴리싱 없음, 여분 링크 2개 포함"
              />
            </div>

            {error ? (
              <p className="mt-4 rounded-lg bg-danger/10 px-3 py-2 text-[12px] font-semibold text-danger">{error}</p>
            ) : null}

            <div className="mt-5 flex gap-2">
              <button type="button" onClick={() => setStep(2)} className="btn btn-outline flex-1 sm:flex-none">‹ 이전</button>
              <button type="button" onClick={() => goNext(3)} className="btn btn-primary flex-1">다음 · 경매 기간</button>
            </div>
          </section>
        ) : null}

        {step === 4 ? (
          <section className="lux-card p-5 sm:p-6">
            <h2 className="text-[18px] font-extrabold text-ink">4단계 · 경매 기간을 고르세요</h2>
            <p className="mt-1 text-[12.5px] leading-relaxed text-ink-2">
              최대 {MAX_AUCTION_HOURS}시간. 인증 딜러만 참여하는 비공개 입찰로 진행됩니다.
            </p>

            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {AUCTION_HOURS.map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setHours(value)}
                  className={cn(
                    'rounded-xl border px-4 py-3 text-left transition',
                    hours === value ? 'border-orange bg-orange/5' : 'border-gold/30 bg-surface hover:border-gold/60'
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[15px] font-bold text-ink">{value}시간</span>
                    {value === 120 ? <Badge tone="orange">추천</Badge> : null}
                  </div>
                  <div className="mt-1 text-[11.5px] text-ink-2">{HOUR_HINT[value]}</div>
                </button>
              ))}
            </div>

            <div className="mt-5 rounded-xl border border-gold/25 bg-surface-2/60 p-4">
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(event) => setAgreed(event.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#E35D12]"
                />
                <span className="text-[12px] leading-relaxed text-ink-2">
                  낙찰 후 현장 검수에서 하자가 확인되면 딜러가 <strong className="text-ink">감가를 요청</strong>할 수 있고,
                  제가 <strong className="text-ink">승인해야만</strong> 거래가 성사됩니다. 거절 시 거래는 결렬됩니다.
                  또한 경매는 최대 120시간 동안 진행되며 마감 후에는 입찰이 불가함에 동의합니다.
                </span>
              </label>
            </div>

            {error ? (
              <p className="mt-4 rounded-lg bg-danger/10 px-3 py-2 text-[12px] font-semibold text-danger">{error}</p>
            ) : null}

            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <button type="button" onClick={() => setStep(3)} className="btn btn-outline sm:w-auto">‹ 이전</button>
              <button type="button" onClick={submit} disabled={submitting} className="btn btn-primary flex-1">
                {submitting ? '등록 중…' : `비공개 경매 시작 · ${hours}시간`}
              </button>
            </div>
            <p className="mt-3 text-[11px] text-ink-3">
              등록 즉시 인증 딜러에게 공개되며, 입찰 금액은 다른 딜러에게 공개되지 않습니다.
            </p>
          </section>
        ) : null}
      </div>

      <aside className="h-fit lg:sticky lg:top-24">
        <div className="lux-card overflow-hidden">
          <div className="aspect-[4/3] w-full bg-surface-2">
            {summaryPhoto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={summaryPhoto} alt="대표 사진" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-ink-3">
                <span className="text-3xl">{CATEGORY_EMOJI[category]}</span>
                <span className="text-[11px] font-semibold">사진을 등록하면 미리보기가 표시됩니다</span>
              </div>
            )}
          </div>
          <div className="p-5">
            <div className="kicker mb-2 text-orange">등록 미리보기</div>
            <div className="text-[15px] font-extrabold text-ink">
              {brand || '브랜드'} · {model || '모델명'}
            </div>
            <div className="mt-1 text-[11.5px] text-ink-3">{reference || '레퍼런스 미입력'}</div>

            <dl className="mt-4 space-y-2.5 text-[12px]">
              <div className="flex justify-between gap-3">
                <dt className="text-ink-3">카테고리</dt>
                <dd className="font-semibold text-ink">{CATEGORY_LABEL[category]}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-3">AI 추정 시세</dt>
                <dd className="font-mono font-bold text-orange">{guidePriceKrw ? formatKrw(guidePriceKrw) : '—'}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-3">경매 기간</dt>
                <dd className="font-semibold text-ink">{hours}시간 (최대 120)</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-3">구성품</dt>
                <dd className="text-right font-semibold text-ink">{components.length > 0 ? components.join(', ') : '단품'}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-3">사진</dt>
                <dd className="font-semibold text-ink">{photos.length}장</dd>
              </div>
            </dl>

            <div className="mt-5 rounded-xl border border-gold/25 bg-surface-2/70 p-3 text-[11px] leading-relaxed text-ink-2">
              <strong className="text-ink">감가 승인제</strong> · 현장 검수에서 감가 요청이 오면 승인 또는 거절을 직접 선택합니다.
              승인 전에는 거래가 확정되지 않습니다.
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
