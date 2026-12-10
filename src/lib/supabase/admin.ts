import { createClient } from '@supabase/supabase-js';
import { SUPABASE_SERVICE_ROLE_KEY, SUPABASE_URL, hasServiceRole } from '@/lib/env';

/**
 * 서비스 롤(RLS 우회) 클라이언트 — 서버 전용.
 * 크론 배치, 운영 스크립트 등 신뢰된 작업에만 사용합니다.
 */
export function createSupabaseAdminClient() {
  if (!hasServiceRole) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY 가 설정되지 않았습니다.');
  }
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}
