import { cookies } from 'next/headers';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { SUPABASE_ANON_KEY, SUPABASE_URL, hasSupabase } from '@/lib/env';

/**
 * 서버 컴포넌트 / 라우트 핸들러용 Supabase 클라이언트.
 * RLS 는 로그인 사용자의 JWT 로 평가됩니다.
 */
export function createSupabaseServerClient() {
  if (!hasSupabase) {
    throw new Error('Supabase 환경변수가 설정되지 않았습니다.');
  }

  const cookieStore = cookies();

  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // 서버 컴포넌트에서는 쿠키를 쓸 수 없습니다.
          // 세션 갱신은 middleware.ts 가 담당하므로 무시해도 안전합니다.
        }
      }
    }
  });
}
