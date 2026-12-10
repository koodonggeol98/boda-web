import { jsonError, jsonOk, readJson, supabaseErrorMessage } from '@/lib/api';
import { DISPUTE_CATEGORY_LABEL } from '@/lib/constants';
import { isDemoMode } from '@/lib/env';
import { authenticate, isUuid } from '@/lib/route-auth';
import type { DisputeCategory } from '@/lib/types';

interface DisputeBody {
  auctionId?: unknown;
  targetId?: unknown;
  category?: unknown;
  title?: unknown;
  description?: unknown;
}

const CATEGORIES = Object.keys(DISPUTE_CATEGORY_LABEL) as DisputeCategory[];

/** POST /api/disputes — 거래 신고·분쟁 접수 */
export async function POST(request: Request) {
  const body = await readJson<DisputeBody>(request);
  if (!body) return jsonError('요청 본문을 읽을 수 없습니다.', 400);

  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const category =
    typeof body.category === 'string' && (CATEGORIES as string[]).includes(body.category)
      ? (body.category as DisputeCategory)
      : null;

  if (!category) return jsonError('신고 유형을 선택해 주세요.', 400);
  if (!title || title.length > 80) return jsonError('제목을 80자 이내로 입력해 주세요.', 400);
  if (description.length < 10 || description.length > 1000) {
    return jsonError('상세 내용을 10자 이상 1,000자 이내로 입력해 주세요.', 400);
  }

  const auctionId = isUuid(body.auctionId) ? body.auctionId : null;
  const targetId = isUuid(body.targetId) ? body.targetId : null;

  if (isDemoMode) {
    return jsonOk({ demo: true, notice: '데모 모드에서는 실제 신고가 접수되지 않습니다.' });
  }

  const auth = await authenticate();
  if (!auth) return jsonError('로그인이 필요합니다.', 401);

  if (targetId && targetId === auth.profile.id) {
    return jsonError('본인을 신고할 수 없습니다.', 400);
  }

  const { data, error } = await auth.supabase
    .from('disputes')
    .insert({
      auction_id: auctionId,
      reporter_id: auth.profile.id,
      target_id: targetId,
      category,
      title,
      description,
      status: 'open'
    })
    .select('id')
    .single();

  if (error || !data) {
    console.error('[boda:dispute]', error);
    return jsonError(supabaseErrorMessage(error, '신고 접수에 실패했습니다.'), 400);
  }

  return jsonOk({ id: data.id }, 201);
}
