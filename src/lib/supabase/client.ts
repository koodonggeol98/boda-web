import { createBrowserClient } from '@supabase/ssr';
import { SUPABASE_ANON_KEY, SUPABASE_URL, hasSupabase } from '@/lib/env';

let cached: ReturnType<typeof createBrowserClient> | null = null;

/**
 * 브라우저(클라이언트 컴포넌트)용 Supabase 클라이언트.
 * 세션은 쿠키에 저장되어 서버 컴포넌트/미들웨어와 공유됩니다.
 */
export function createSupabaseBrowserClient() {
  if (!hasSupabase) {
    throw new Error('Supabase 환경변수가 설정되지 않았습니다.');
  }
  if (!cached) {
    cached = createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
  return cached;
}
