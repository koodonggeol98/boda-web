import { jsonError, jsonOk, readJson, supabaseErrorMessage } from '@/lib/api';
import { isDemoMode } from '@/lib/env';
import { authenticate, isUuid } from '@/lib/route-auth';

interface RespondBody {
  approve?: unknown;
  note?: unknown;
}

/** PATCH /api/depreciations/[id] — 판매자의 감가 승인/거절 (respond_depreciation RPC) */
export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const requestId = params.id;
  if (!isUuid(requestId)) return jsonError('잘못된 요청 주소입니다.', 400);

  const body = await readJson<RespondBody>(request);
  if (!body || typeof body.approve !== 'boolean') {
    return jsonError('승인 여부(approve)를 지정해 주세요.', 400);
  }

  const note = typeof body.note === 'string' ? body.note.trim().slice(0, 300) : '';

  if (isDemoMode) {
    return jsonOk({ demo: true, notice: '데모 모드에서는 실제 처리되지 않습니다.' });
  }

  const auth = await authenticate();
  if (!auth) return jsonError('로그인이 필요합니다.', 401);

  const { supabase, profile } = auth;
  if (profile.role === 'admin') return jsonError('관리자는 판매자 응답을 대신할 수 없습니다.', 403);

  const { data, error } = await supabase.rpc('respond_depreciation', {
    p_request_id: requestId,
    p_approve: body.approve,
    p_note: note || null
  });

  if (error) {
    console.error('[boda:respond-depreciation]', error);
    return jsonError(supabaseErrorMessage(error, '감가 요청 처리에 실패했습니다.'), 400);
  }

  return jsonOk({ request: data });
}
