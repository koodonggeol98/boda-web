'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { hasSupabase } from '@/lib/env';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';

type Area = 'shop' | 'partner' | 'admin';

interface AuthFormProps {
  area?: Area;
  next: string;
  heading: string;
  description?: string;
}

const ERROR_MAP: Array<[RegExp, string]> = [
  [/Invalid login credentials/i, '이메일 또는 비밀번호가 올바르지 않습니다.'],
  [/Email not confirmed/i, '이메일 인증이 완료되지 않았습니다. 메일함의 확인 링크를 눌러 주세요.'],
  [/User already registered/i, '이미 가입된 이메일입니다. 로그인해 주세요.'],
  [/Password should be at least/i, '비밀번호는 6자 이상이어야 합니다.'],
  [/rate limit|too many requests/i, '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.']
];

function translate(message: string): string {
  const hit = ERROR_MAP.find(([pattern]) => pattern.test(message));
  return hit ? hit[1] : message;
}

export function AuthForm({ area = 'shop', next, heading, description }: AuthFormProps) {
  const router = useRouter();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  if (!hasSupabase) {
    return (
      <div className="lux-card p-6">
        <div className="kicker mb-2 text-orange">DEMO</div>
        <h2 className="text-[20px] font-extrabold text-ink">{heading}</h2>
        <p className="mt-2 text-[13px] leading-relaxed text-ink-2">
          아직 Supabase 프로젝트가 연결되지 않아 로그인 없이 데모 데이터로 화면을 둘러볼 수 있습니다.
          실제 계정·경매를 쓰려면 <code className="rounded bg-surface-2 px-1 py-0.5 font-mono text-[11.5px]">.env.local</code>{' '}
          에 Supabase 키를 넣고 <code className="rounded bg-surface-2 px-1 py-0.5 font-mono text-[11.5px]">supabase/schema.sql</code>{' '}
          을 실행하세요.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href={area === 'partner' ? '/partner/hall' : area === 'admin' ? '/admin' : '/'} className="btn btn-primary">
            데모로 둘러보기
          </Link>
          <Link href="/" className="btn btn-outline">
            보다 홈
          </Link>
        </div>
      </div>
    );
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);

    try {
      const supabase = createSupabaseBrowserClient();

      if (mode === 'signup') {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { display_name: displayName.trim() || email.split('@')[0] }
          }
        });
        if (signUpError) throw signUpError;

        if (!data.session) {
          setMessage('가입 확인 메일을 보냈습니다. 메일의 링크를 눌러 인증한 뒤 로그인해 주세요.');
          setMode('signin');
          return;
        }
        router.replace(next);
        router.refresh();
        return;
      }

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password
      });
      if (signInError) throw signInError;

      router.replace(next);
      router.refresh();
    } catch (caught) {
      const raw = caught instanceof Error ? caught.message : '로그인에 실패했습니다.';
      setError(translate(raw));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="lux-card overflow-hidden">
      <div className="border-b border-gold/25 bg-lux-soft px-6 py-5">
        <div className="kicker mb-2 text-orange">{area === 'partner' ? 'BODA PARTNER' : area === 'admin' ? 'BODA ADMIN' : 'BODA MEMBER'}</div>
        <h2 className="text-[21px] font-extrabold tracking-tight text-ink">{heading}</h2>
        {description ? <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-2">{description}</p> : null}
      </div>

      <div className="p-6">
        <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-surface-2 p-1">
          <button
            type="button"
            onClick={() => { setMode('signin'); setError(null); setMessage(null); }}
            className={cn(
              'rounded-lg py-2 text-[12.5px] font-bold transition',
              mode === 'signin' ? 'bg-surface text-ink shadow-lux' : 'text-ink-2'
            )}
          >
            로그인
          </button>
          <button
            type="button"
            onClick={() => { setMode('signup'); setError(null); setMessage(null); }}
            className={cn(
              'rounded-lg py-2 text-[12.5px] font-bold transition',
              mode === 'signup' ? 'bg-surface text-ink shadow-lux' : 'text-ink-2'
            )}
          >
            회원가입
          </button>
        </div>

        <form onSubmit={submit} className="space-y-3.5">
          {mode === 'signup' ? (
            <div>
              <label className="label" htmlFor="display-name">이름</label>
              <input
                id="display-name"
                className="field"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                placeholder="홍길동"
                autoComplete="name"
              />
            </div>
          ) : null}

          <div>
            <label className="label" htmlFor="email">이메일</label>
            <input
              id="email"
              type="email"
              required
              className="field"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
            />
          </div>

          <div>
            <label className="label" htmlFor="password">비밀번호</label>
            <input
              id="password"
              type="password"
              required
              minLength={6}
              className="field"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="6자 이상"
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            />
          </div>

          {error ? (
            <p className="rounded-lg bg-danger/10 px-3 py-2 text-[12px] font-semibold leading-relaxed text-danger">{error}</p>
          ) : null}
          {message ? (
            <p className="rounded-lg bg-ok/10 px-3 py-2 text-[12px] font-semibold leading-relaxed text-ok">{message}</p>
          ) : null}

          <button type="submit" disabled={busy} className="btn btn-primary w-full">
            {busy ? '처리 중…' : mode === 'signin' ? '로그인' : '가입하고 시작하기'}
          </button>
        </form>

        <p className="mt-4 text-[11.5px] leading-relaxed text-ink-3">
          {area === 'partner'
            ? '딜러 계정은 가입 후 사업자 심사를 통과해야 경매장에 입찰할 수 있습니다.'
            : area === 'admin'
              ? '관리자 계정은 운영팀이 Supabase 에서 role 을 admin 으로 지정합니다.'
              : '가입 후 바로 시계·주얼리 사진을 올려 AI 시세를 확인할 수 있습니다.'}
        </p>
      </div>
    </div>
  );
}
