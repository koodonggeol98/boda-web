import { redirect } from 'next/navigation';
import { isDemoMode } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getProfileById } from '@/lib/queries';
import { DEMO_ADMIN, DEMO_CONSUMER, DEMO_DEALER } from '@/lib/demo';
import type { Profile } from '@/lib/types';

/**
 * 서버 컴포넌트용 접근 가드.
 * DEMO 모드에서는 각 영역의 목업 계정으로 통과합니다.
 */

export async function requireUser(next: string = '/my'): Promise<Profile> {
  if (isDemoMode) return DEMO_CONSUMER;

  const supabase = createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }

  const profile = await getProfileById(user.id, supabase);
  if (!profile) {
    redirect('/login?error=profile');
  }
  return profile;
}

export async function requireDealer(next: string = '/partner/hall'): Promise<Profile> {
  if (isDemoMode) return DEMO_DEALER;

  const supabase = createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/partner/login?next=${encodeURIComponent(next)}`);
  }

  const profile = await getProfileById(user.id, supabase);
  if (!profile) {
    redirect('/partner/login?error=profile');
  }

  if (profile.role === 'admin') {
    // 관리자는 딜러 업무 화면을 열람할 수 없습니다.
    redirect('/admin');
  }

  if (profile.role !== 'dealer') {
    redirect('/partner?state=apply');
  }

  if (profile.is_permanently_banned || profile.dealer_status === 'suspended') {
    redirect('/partner?state=banned');
  }

  if (profile.dealer_status !== 'approved') {
    redirect(`/partner?state=${profile.dealer_status}`);
  }

  return profile;
}

export async function requirePartnerAccount(next: string = '/partner/apply'): Promise<Profile> {
  if (isDemoMode) return DEMO_CONSUMER;

  const supabase = createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/partner/login?next=${encodeURIComponent(next)}`);
  }

  const profile = await getProfileById(user.id, supabase);
  if (!profile) {
    redirect('/partner/login?error=profile');
  }
  return profile;
}

export async function requireAdmin(): Promise<Profile> {
  if (isDemoMode) return DEMO_ADMIN;

  const supabase = createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/admin/login');
  }

  const profile = await getProfileById(user.id, supabase);
  if (!profile || profile.role !== 'admin') {
    redirect('/admin/login?error=forbidden');
  }
  return profile;
}
