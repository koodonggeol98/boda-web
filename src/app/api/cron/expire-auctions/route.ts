import { jsonError, jsonOk } from '@/lib/api';
import { CRON_SECRET, hasServiceRole } from '@/lib/env';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/cron/expire-auctions
 * - Vercel Cron(Authorization: Bearer CRON_SECRET) 또는 수동 호출
 * - 120시간이 지난 live 경매를 expired 로 전환하고 미선택 입찰을 lost 처리
 */
export async function GET(request: Request) {
  if (CRON_SECRET) {
    const authorization = request.headers.get('authorization') ?? '';
    if (authorization !== `Bearer ${CRON_SECRET}`) {
      return jsonError('인증되지 않은 요청입니다.', 401);
    }
  }

  if (!hasServiceRole) {
    return jsonError('SUPABASE_SERVICE_ROLE_KEY 가 설정되지 않았습니다.', 500);
  }

  try {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase.rpc('expire_auctions');

    if (error) {
      console.error('[boda:cron-expire]', error);
      return jsonError('경매 만료 처리에 실패했습니다.', 500);
    }

    return jsonOk({ expired: data ?? 0, ranAt: new Date().toISOString() });
  } catch (error) {
    console.error('[boda:cron-expire]', error);
    return jsonError('경매 만료 처리 중 오류가 발생했습니다.', 500);
  }
}
