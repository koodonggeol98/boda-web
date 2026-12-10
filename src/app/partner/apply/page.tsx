import type { Metadata } from 'next';
import Link from 'next/link';
import { DealerApplyForm } from '@/components/DealerApplyForm';
import { Notice } from '@/components/ui';
import { requirePartnerAccount } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: '입점 신청'
};

export default async function PartnerApplyPage() {
  const viewer = await requirePartnerAccount('/partner/apply');

  return (
    <div className="shell py-8 sm:py-10">
      <Link href="/partner" className="text-[12px] font-bold text-ink-2 hover:text-orange">← 입점 안내</Link>

      <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div>
          <div className="kicker mb-2 text-orange">PARTNER APPLICATION</div>
          <h1 className="text-[26px] font-extrabold tracking-tight text-ink">보다 파트너 입점 심사</h1>
          <p className="mt-2 max-w-2xl text-[12.5px] leading-relaxed text-ink-2">
            운영팀이 사업자등록증, 매장 사진, SNS·쇼핑몰을 확인합니다. 승인 전에는 입찰할 수 없으며,
            허위 정보가 확인되면 즉시 반려됩니다.
          </p>

          <div className="mt-5">
            <DealerApplyForm
              viewer={viewer}
              defaultValues={{
                businessName: viewer.business_name,
                businessNumber: viewer.business_number,
                representativeName: viewer.representative_name,
                storeAddress: viewer.store_address,
                snsUrl: viewer.sns_url,
                shopUrl: viewer.shop_url
              }}
            />
          </div>
        </div>

        <aside className="space-y-3">
          <div className="lux-card p-5">
            <div className="kicker mb-2 text-orange">심사 기준</div>
            <ul className="space-y-2.5 text-[12px] leading-relaxed text-ink-2">
              <li>· 사업자등록증상 상호·대표자와 신청 정보 일치</li>
              <li>· 실제 매장 또는 쇼핑몰 운영 이력 확인</li>
              <li>· 시계·주얼리·귀금속 취급 실적</li>
              <li>· 최근 1년 내 중대한 거래 분쟁 이력 없음</li>
            </ul>
          </div>

          <div className="lux-card p-5">
            <div className="kicker mb-2 text-orange">승인 후</div>
            <ul className="space-y-2.5 text-[12px] leading-relaxed text-ink-2">
              <li>· 실시간 비공개 매입 경매 열람</li>
              <li>· AI 스펙·하자 리포트 기반 입찰</li>
              <li>· 낙찰·거래 성사율 대시보드</li>
              <li>· 성사율 30% 미만 시 영구 정지</li>
            </ul>
          </div>

          <Notice tone="muted" title="심사 소요">
            영업일 기준 1~2일. 보완이 필요하면 등록한 연락처로 안내드립니다.
          </Notice>
        </aside>
      </div>
    </div>
  );
}
