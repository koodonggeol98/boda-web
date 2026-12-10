import type { Metadata } from 'next';
import Link from 'next/link';
import { SellWizard } from '@/components/SellWizard';
import { requireUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: '경매 등록',
  description: '사진 한 장으로 AI 시세 확인 후 120시간 비공개 매입 경매를 시작하세요.'
};

const GUIDE = [
  {
    title: '사진은 6장까지',
    body: '정면 다이얼, 측면·용두, 백케이스 각인, 보증서·박스 순서로 올리면 인식률이 가장 좋습니다.'
  },
  {
    title: '하자는 미리',
    body: '생활 기스·폴리싱 이력도 숨기지 마세요. 감가 분쟁의 90%는 사전 고지로 막을 수 있습니다.'
  },
  {
    title: '기간은 120시간 추천',
    body: '딜러가 비교·검수할 시간이 필요합니다. 급하지 않다면 최대 기간이 가장 높은 견적을 부릅니다.'
  }
];

export default async function SellPage() {
  const viewer = await requireUser('/sell');

  return (
    <div className="shell py-8 sm:py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          <div className="kicker mb-2 text-orange">SELL WITH BODA</div>
          <h1 className="text-[26px] font-extrabold leading-tight tracking-tight text-ink sm:text-[32px]">
            사진 한 장이면,
            <br className="sm:hidden" /> 딜러들이 먼저 값을 부릅니다
          </h1>
          <p className="mt-3 text-[13px] leading-relaxed text-ink-2">
            AI 가 브랜드와 레퍼런스를 인식하고, 사업자 심사를 통과한 딜러만 비공개로 견적을 냅니다.
            최대 120시간 동안 비교한 뒤 직접 낙찰자를 선택하세요.
          </p>
        </div>
        <Link href="/my" className="text-[12px] font-bold text-orange underline-offset-4 hover:underline">
          내 경매 보기 →
        </Link>
      </div>

      <SellWizard viewer={viewer} />

      <div className="mt-10 grid gap-3 sm:grid-cols-3">
        {GUIDE.map((item, index) => (
          <div key={item.title} className="lux-panel p-4">
            <div className="font-mono text-[11px] font-bold text-orange">TIP 0{index + 1}</div>
            <div className="mt-1.5 text-[13px] font-extrabold text-ink">{item.title}</div>
            <p className="mt-1 text-[11.5px] leading-relaxed text-ink-2">{item.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
