import { jsonError, jsonOk, readJson, supabaseErrorMessage } from '@/lib/api';
import { isDemoMode } from '@/lib/env';
import { authenticate, isUuid } from '@/lib/route-auth';

interface AwardBody {
  bidId?: unknown;
}

/** POST /api/auctions/[id]/award — 판매자 낙찰자 선택 (award_auction RPC) */
export async function POST(request: Request, { params }: { params: { id: string } }) {
  const auctionId = params.id;
  if (!isUuid(auctionId)) return jsonError('잘못된 경매 주소입니다.', 400);

  const body = await readJson<AwardBody>(request);
  const bidId = body?.bidId;

  if (!isUuid(bidId)) return jsonError('선택한 입찰을 확인해 주세요.', 400);

  if (isDemoMode) {
    return jsonOk({ demo: true, notice: '데모 모드에서는 실제 낙찰 처리가 되지 않습니다.' });
  }

  const auth = await authenticate();
  if (!auth) return jsonError('로그인이 필요합니다.', 401);

  const { supabase, profile } = auth;

  if (profile.role === 'admin') {
    return jsonError('관리자는 낙찰자를 선택할 수 없습니다.', 403);
  }

  const { data, error } = await supabase.rpc('award_auction', {
    p_auction_id: auctionId,
    p_bid_id: bidId
  });

  if (error) {
    console.error('[boda:award]', error);
    return jsonError(supabaseErrorMessage(error, '낙찰자 선택에 실패했습니다.'), 400);
  }

  return jsonOk({ auction: data });
}
