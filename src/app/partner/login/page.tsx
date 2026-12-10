import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthForm } from '@/components/AuthForm';
import { Notice } from '@/components/ui';

export const metadata: Metadata = {
  title: '파트너 로그인'
};

export default function PartnerLoginPage({
  searchParams
}: {
  searchParams: { [key: string]: string | string[] | undefined };
}) {
  const nextParam = typeof searchParams.next === 'string' ? searchParams.next : '';
  const next = nextParam.startsWith('/partner') && !nextParam.startsWith('//') ? nextParam : '/partner/hall';
  const error = typeof searchParams.error === 'string' ? searchParams.error : '';

  return (
    <div className="shell grid gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-center lg:py-16">
      <div className="max-w-md">
        <div className="kicker mb-3 text-orange">BODA PARTNER</div>
        <h1 className="text-[27px] font-extrabold leading-tight tracking-tight text-ink sm:text-[33px]">
          인증된 사업자만,
          <br />
          진짜 매물을 먼저 봅니다
        </h1>
        <p className="mt-4 text-[13px] leading-relaxed text-ink-2">
          사업자등록증·매장 사진·SNS/쇼핑몰 심사를 통과한 딜러에게 비공개 매입 경매가 열립니다.
          다른 딜러의 입찰 금액은 보이지 않습니다.
        </p>

        {error === 'forbidden' ? (
          <div className="mt-5">
            <Notice tone="danger" title="접근 권한 없음">
              관리자 계정은 딜러 화면을 사용할 수 없습니다. 운영 콘솔을 이용해 주세요.
            </Notice>
          </div>
        ) : null}

        <p className="mt-8 text-[11.5px] text-ink-3">
          아직 사업자 계정이 없나요? 먼저 회원가입 후{' '}
          <Link href="/partner/apply" className="font-bold text-orange underline-offset-4 hover:underline">
            입점 신청
          </Link>
          을 진행해 주세요.
        </p>
      </div>

      <AuthForm
        area="partner"
        next={next}
        heading="보다_파트너용 로그인"
        description="승인된 딜러 계정으로 로그인하세요."
      />
    </div>
  );
}
