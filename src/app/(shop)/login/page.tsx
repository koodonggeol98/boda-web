import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthForm } from '@/components/AuthForm';

export const metadata: Metadata = {
  title: '로그인'
};

export default function LoginPage({
  searchParams
}: {
  searchParams: { [key: string]: string | string[] | undefined };
}) {
  const nextParam = typeof searchParams.next === 'string' ? searchParams.next : '';
  const next = nextParam.startsWith('/') && !nextParam.startsWith('//') ? nextParam : '/my';

  return (
    <div className="shell grid gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-center lg:py-16">
      <div className="max-w-md">
        <div className="kicker mb-3 text-orange">MEMBER</div>
        <h1 className="text-[28px] font-extrabold leading-tight tracking-tight text-ink sm:text-[34px]">
          내 시계의 가치,
          <br />
          딜러들이 먼저 말하게 하세요
        </h1>
        <ul className="mt-6 space-y-3 text-[13px] text-ink-2">
          <li className="flex gap-2.5">
            <span className="text-orange">01</span>
            사진 한 장으로 AI 시세 확인
          </li>
          <li className="flex gap-2.5">
            <span className="text-orange">02</span>
            인증 딜러 비공개 견적 비교
          </li>
          <li className="flex gap-2.5">
            <span className="text-orange">03</span>
            감가 승인제로 안전한 정산
          </li>
        </ul>
        <p className="mt-8 text-[11.5px] text-ink-3">
          파트너 딜러이신가요? <Link href="/partner/login" className="font-bold text-orange underline-offset-4 hover:underline">보다_파트너용 로그인</Link>
        </p>
      </div>

      <AuthForm
        area="shop"
        next={next}
        heading="보다 회원 로그인"
        description="이메일로 로그인하고 경매를 시작하세요."
      />
    </div>
  );
}
