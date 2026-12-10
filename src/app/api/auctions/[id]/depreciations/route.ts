import { jsonError, jsonOk, readJson, supabaseErrorMessage, toNumber } from '@/lib/api';
import { isDemoMode } from '@/lib/env';
import { authenticate, isUuid } from '@/lib/route-auth';

interface DepreciationBody {
  bidId?: unknown;
  reason?: unknown;
  amountKrw?: unknown;
}

/** POST /api/auctions/[id]/depreciations — 낙찰 딜러의 현장 감가 요청 */
export async function POST(request: Request, { params }: { params: { id: string } }) {
  const auctionId = params.id;
  if (!isUuid(auctionId)) return jsonError('잘못된 경매 주소입니다.', 400);

  const body = await readJson<DepreciationBody>(request);
  if (!body) return jsonError('요청 본문을 읽을 수 없습니다.', 400);

  const bidId = body.bidId;
  const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
  const amountKrw = toNumber(body.amountKrw);

  if (!isUuid(bidId)) return jsonError('낙찰 입찰을 확인해 주세요.', 400);
  if (reason.length < 5) return jsonError('감가 사유를 구체적으로 적어 주세요.', 400);
  if (reason.length > 300) return jsonError('감가 사유는 300자 이내로 적어 주세요.', 400);
  if (!amountKrw || amountKrw <= 0) return jsonError('감가 금액을 입력해 주세요.', 400);

  if (isDemoMode) {
    return jsonOk({ demo: true, notice: '데모 모드에서는 실제 감가 요청이 저장되지 않습니다.' });
  }

  const auth = await authenticate();
  if (!auth) return jsonError('로그인이 필요합니다.', 401);

  const { supabase, profile } = auth;
  if (profile.role !== 'dealer') return jsonError('딜러만 감가를 요청할 수 있습니다.', 403);

  const { data: bid, error: bidError } = await supabase
    .from('bids')
    .select('id, auction_id, dealer_id, amount_krw, status')
    .eq('id', bidId)
    .eq('auction_id', auctionId)
    .maybeSingle();

  if (bidError || !bid) return jsonError('낙찰 입찰을 찾을 수 없습니다.', 404);
  if (bid.dealer_id !== profile.id) return jsonError('본인 입찰에만 감가를 요청할 수 있습니다.', 403);
  if (bid.status !== 'selected') return jsonError('낙찰된 거래에만 감가를 요청할 수 있습니다.', 400);

  const originalAmount = Number(bid.amount_krw);
  if (amountKrw >= originalAmount) {
    return jsonError('감가 금액은 낙찰가보다 작아야 합니다.', 400);
  }

  const { data: auction, error: auctionError } = await supabase
    .from('auctions')
    .select('id, seller_id, status')
    .eq('id', auctionId)
    .maybeSingle();

  if (auctionError || !auction) return jsonError('경매를 찾을 수 없습니다.', 404);
  if (auction.status !== 'awarded') {
    return jsonError('낙찰 후 검수 단계에서만 감가를 요청할 수 있습니다.', 400);
  }

  const { data, error } = await supabase
    .from('depreciation_requests')
    .insert({
      auction_id: auctionId,
      bid_id: bidId,
      seller_id: auction.seller_id,
      dealer_id: profile.id,
      reason,
      amount_krw: Math.round(amountKrw),
      original_amount_krw: originalAmount,
      status: 'pending'
    })
    .select('id')
    .single();

  if (error || !data) {
    console.error('[boda:depreciation]', error);
    const message = supabaseErrorMessage(error, '감가 요청에 실패했습니다.');
    return jsonError(
      message.includes('duplicate') ? '이미 대기 중인 감가 요청이 있습니다.' : message,
      400
    );
  }

  return jsonOk({ id: data.id }, 201);
}
