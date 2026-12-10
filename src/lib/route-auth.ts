import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getProfileById } from '@/lib/queries';
import type { Profile } from '@/lib/types';

export interface RouteAuth {
  profile: Profile;
  supabase: ReturnType<typeof createSupabaseServerClient>;
}

/** 라우트 핸들러용 인증 — 쿠키 세션의 사용자와 프로필을 반환 */
export async function authenticate(): Promise<RouteAuth | null> {
  const supabase = createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) return null;

  const profile = await getProfileById(user.id, supabase);
  if (!profile) return null;

  return { profile, supabase };
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_RE.test(value);
}
