import { jsonError, jsonOk, readJson, supabaseErrorMessage } from '@/lib/api';
import { isDemoMode } from '@/lib/env';
import { authenticate, isUuid } from '@/lib/route-auth';

interface ActionBody {
  action?: unknown;
  reason?: unknown;
}

/** PATCH /api/admin/dealers/[id] — 입점 승인/반려, 영구 정지/해제 */
export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const dealerId = params.id;
  if (!isUuid(dealerId)) return jsonError('잘못된 딜러 주소입니다.', 400);

  const body = await readJson<ActionBody>(request);
  const action = typeof body?.action === 'string' ? body.action : '';
  const reason = typeof body?.reason === 'string' ? body.reason.trim().slice(0, 300) : '';

  if (!['approve', 'reject', 'ban', 'unban'].includes(action)) {
    return jsonError('action 은 approve · reject · ban · unban 중 하나여야 합니다.', 400);
  }

  if (isDemoMode) {
    return jsonOk({ demo: true, notice: '데모 모드에서는 실제 처리되지 않습니다.' });
  }

  const auth = await authenticate();
  if (!auth) return jsonError('로그인이 필요합니다.', 401);
  if (auth.profile.role !== 'admin') return jsonError('관리자만 처리할 수 있습니다.', 403);

  const { supabase } = auth;

  if (action === 'approve' || action === 'reject') {
    const { error } = await supabase.rpc('admin_review_dealer', {
      p_dealer_id: dealerId,
      p_approve: action === 'approve',
      p_reason: reason || null
    });
    if (error) {
      console.error('[boda:admin-dealer-review]', error);
      return jsonError(supabaseErrorMessage(error, '심사 처리에 실패했습니다.'), 400);
    }
    return jsonOk({ action });
  }

  if (action === 'ban' && !reason) {
    return jsonError('영구 정지 사유를 입력해 주세요.', 400);
  }

  const { error } = await supabase.rpc('set_dealer_ban', {
    p_dealer_id: dealerId,
    p_banned: action === 'ban',
    p_reason: reason || null
  });

  if (error) {
    console.error('[boda:admin-dealer-ban]', error);
    return jsonError(supabaseErrorMessage(error, '제재 처리에 실패했습니다.'), 400);
  }

  return jsonOk({ action });
}
