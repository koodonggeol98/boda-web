import type { Metadata } from 'next';
import { AuthForm } from '@/components/AuthForm';
import { Notice } from '@/components/ui';

export const metadata: Metadata = {
  title: '관리자 로그인'
};

export default function AdminLoginPage({
  searchParams
}: {
  searchParams: { [key: string]: string | string[] | undefined };
}) {
  const error = typeof searchParams.error === 'string' ? searchParams.error : '';

  return (
    <div className="shell grid gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-center lg:py-16">
      <div className="max-w-md">
        <div className="kicker mb-3 text-orange">BODA ADMIN</div>
        <h1 className="text-[27px] font-extrabold leading-tight tracking-tight text-ink sm:text-[33px]">
          심사 · 제재 · 분쟁,
          <br />
          한 화면에서
        </h1>
        <p className="mt-4 text-[13px] leading-relaxed text-ink-2">
          딜러 입점 심사와 거래 성사율 모니터링, 신고 처리까지. 운영팀 계정으로만 접근할 수 있습니다.
        </p>

        {error === 'forbidden' ? (
          <div className="mt-5">
            <Notice tone="danger" title="관리자 권한이 없습니다">
              이 계정은 관리자 role 이 아닙니다. Supabase profiles 테이블에서 role 을 admin 으로 지정한 계정으로 로그인해 주세요.
            </Notice>
          </div>
        ) : null}
      </div>

      <AuthForm area="admin" next="/admin" heading="관리자 로그인" description="운영팀 전용 콘솔입니다." />
    </div>
  );
}
