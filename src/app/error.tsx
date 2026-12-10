'use client';

import { useEffect } from 'react';

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('[boda:client]', error);
  }, [error]);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <div className="kicker text-orange">ERROR</div>
      <h1 className="mt-2 text-[22px] font-extrabold text-ink">잠시 문제가 생겼습니다</h1>
      <p className="mt-2 max-w-md text-[12.5px] leading-relaxed text-ink-2">
        화면을 다시 불러오면 대부분 해결됩니다. 계속되면 운영팀에 알려 주세요.
      </p>
      <button type="button" onClick={reset} className="btn btn-primary btn-sm mt-6">
        다시 시도
      </button>
    </div>
  );
}
