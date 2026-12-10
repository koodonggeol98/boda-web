import { jsonError, jsonOk, readJson, supabaseErrorMessage } from '@/lib/api';
import { DISPUTE_STATUS_LABEL } from '@/lib/constants';
import { isDemoMode } from '@/lib/env';
import { authenticate, isUuid } from '@/lib/route-auth';
import type { DisputeStatus } from '@/lib/types';

interface UpdateBody {
  status?: unknown;
  resolutionNote?: unknown;
}

const STATUSES = Object.keys(DISPUTE_STATUS_LABEL) as DisputeStatus[];

/** PATCH /api/admin/disputes/[id] — 분쟁 상태·처리 메모 갱신 */
export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const disputeId = params.id;
  if (!isUuid(disputeId)) return jsonError('잘못된 분쟁 주소입니다.', 400);

  const body = await readJson<UpdateBody>(request);
  const status =
    typeof body?.status === 'string' && (STATUSES as string[]).includes(body.status)
      ? (body.status as DisputeStatus)
      : null;
  const note = typeof body?.resolutionNote === 'string' ? body.resolutionNote.trim().slice(0, 500) : '';

  if (!status) return jsonError('변경할 상태를 선택해 주세요.', 400);
  if ((status === 'resolved' || status === 'dismissed') && note.length < 2) {
    return jsonError('처리 완료·기각 시 처리 메모를 남겨 주세요.', 400);
  }

  if (isDemoMode) {
    return jsonOk({ demo: true, notice: '데모 모드에서는 실제 처리되지 않습니다.' });
  }

  const auth = await authenticate();
  if (!auth) return jsonError('로그인이 필요합니다.', 401);
  if (auth.profile.role !== 'admin') return jsonError('관리자만 처리할 수 있습니다.', 403);

  const { error } = await auth.supabase.rpc('admin_update_dispute', {
    p_dispute_id: disputeId,
    p_status: status,
    p_note: note || null
  });

  if (error) {
    console.error('[boda:admin-dispute]', error);
    return jsonError(supabaseErrorMessage(error, '분쟁 처리에 실패했습니다.'), 400);
  }

  return jsonOk({ status });
}
