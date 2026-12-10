import { jsonError, jsonOk, readJson, supabaseErrorMessage, toNumber } from '@/lib/api';
import { isDemoMode } from '@/lib/env';
import { authenticate, isUuid } from '@/lib/route-auth';

interface BidBody {
  amountKrw?: unknown;
  memo?: unknown;
}

/** POST /api/auctions/[id]/bids — 딜러 비공개 입찰 (1경매 1입찰, 마감 전 수정) */
export async function POST(request: Request, { params }: { params: { id: string } }) {
  const auctionId = params.id;
  if (!isUuid(auctionId)) return jsonError('잘못된 경매 주소입니다.', 400);

  const body = await readJson<BidBody>(request);
  if (!body) return jsonError('요청 본문을 읽을 수 없습니다.', 400);

  const amountKrw = toNumber(body.amountKrw);
  const memo = typeof body.memo === 'string' ? body.memo.trim().slice(0, 120) : '';

  if (!amountKrw || amountKrw <= 0) return jsonError('입찰 금액을 입력해 주세요.', 400);
  if (amountKrw > 100_000_000_000) return jsonError('입찰 금액이 너무 큽니다.', 400);

  if (isDemoMode) {
    return jsonOk({ demo: true, notice: '데모 모드에서는 실제 입찰이 저장되지 않습니다.' });
  }

  const auth = await authenticate();
  if (!auth) return jsonError('로그인이 필요합니다.', 401);

  const { supabase, profile } = auth;

  if (profile.role !== 'dealer') {
    return jsonError('승인된 사업자 딜러만 입찰할 수 있습니다.', 403);
  }
  if (profile.dealer_status !== 'approved' || profile.is_permanently_banned) {
    return jsonError('입찰 권한이 없는 계정입니다. 입점 상태를 확인해 주세요.', 403);
  }

  const { data, error } = await supabase
    .from('bids')
    .upsert(
      {
        auction_id: auctionId,
        dealer_id: profile.id,
        amount_krw: Math.round(amountKrw),
        memo: memo || null,
        status: 'submitted'
      },
      { onConflict: 'auction_id,dealer_id' }
    )
    .select('id, amount_krw')
    .single();

  if (error || !data) {
    console.error('[boda:bids]', error);
    return jsonError(supabaseErrorMessage(error, '입찰에 실패했습니다.'), 400);
  }

  return jsonOk({ id: data.id, amountKrw: data.amount_krw });
}
