import Link from 'next/link';
import { BrandMark } from '@/components/BrandMark';
import { isDemoMode } from '@/lib/env';

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-gold/25 bg-[#1B120E] text-[#D8C8B9]">
      <div className="shell grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2">
          <BrandMark tone="light" sub="PRIVATE AUCTION" />
          <p className="mt-4 max-w-md text-[12.5px] leading-relaxed text-[#A9988A]">
            시계·주얼리·귀금속을 위한 120시간 비공개 매입 경매. AI 사진 인식으로 시세를 확인하고,
            인증된 사업자 딜러의 견적을 비교한 뒤 직접 낙찰자를 선택하세요.
          </p>
          <p className="mt-4 text-[11px] text-[#7E6F63]">
            정식 오픈 준비 중입니다. 문의 채널은 오픈 시 안내드립니다.
          </p>
        </div>

        <div>
          <div className="kicker mb-3 text-[#8A7A6D]">서비스</div>
          <ul className="space-y-2 text-[12.5px]">
            <li><Link href="/sell" className="hover:text-white">경매 등록</Link></li>
            <li><Link href="/my" className="hover:text-white">내 경매</Link></li>
            <li><Link href="/#how" className="hover:text-white">이용 방법</Link></li>
            <li><Link href="/#trust" className="hover:text-white">안전 장치</Link></li>
          </ul>
        </div>

        <div>
          <div className="kicker mb-3 text-[#8A7A6D]">파트너</div>
          <ul className="space-y-2 text-[12.5px]">
            <li><Link href="/partner" className="hover:text-white">입점 안내</Link></li>
            <li><Link href="/partner/hall" className="hover:text-white">경매장</Link></li>
            <li><Link href="/partner/bids" className="hover:text-white">내 입찰</Link></li>
            <li><Link href="/admin" className="hover:text-white">관리자</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 py-5">
        <div className="shell flex flex-wrap items-center justify-between gap-3 text-[10.5px] text-[#7E6F63]">
          <span>© {new Date().getFullYear()} BODA. All rights reserved.</span>
          <span className="flex items-center gap-3">
            {isDemoMode ? <span className="text-warn">DEMO MODE</span> : <span>SECURED BY SUPABASE</span>}
            <span>PRIVATE AUCTION</span>
          </span>
        </div>
      </div>
    </footer>
  );
}
