import { jsonError, jsonOk, readJson, supabaseErrorMessage } from '@/lib/api';
import { isDemoMode } from '@/lib/env';
import { authenticate } from '@/lib/route-auth';

interface ApplyBody {
  businessName?: unknown;
  businessNumber?: unknown;
  representativeName?: unknown;
  storeAddress?: unknown;
  snsUrl?: unknown;
  shopUrl?: unknown;
  docs?: unknown;
}

function text(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function normalizeBusinessNumber(value: string): string | null {
  const digits = value.replace(/[^0-9]/g, '');
  if (digits.length !== 10) return null;
  return `${digits.slice(0, 3)}-${digits.slice(3, 5)}-${digits.slice(5)}`;
}

/** POST /api/dealer/apply — 사업자 딜러 입점 신청 (role: user → dealer, status: pending) */
export async function POST(request: Request) {
  const body = await readJson<ApplyBody>(request);
  if (!body) return jsonError('요청 본문을 읽을 수 없습니다.', 400);

  const businessName = text(body.businessName, 80);
  const businessNumber = normalizeBusinessNumber(text(body.businessNumber, 20));
  const representativeName = text(body.representativeName, 40);
  const storeAddress = text(body.storeAddress, 200);
  const snsUrl = text(body.snsUrl, 300);
  const shopUrl = text(body.shopUrl, 300);

  if (!businessName) return jsonError('상호를 입력해 주세요.', 400);
  if (!businessNumber) return jsonError('사업자등록번호 10자리를 정확히 입력해 주세요.', 400);
  if (!representativeName) return jsonError('대표자명을 입력해 주세요.', 400);

  const docs = Array.isArray(body.docs)
    ? body.docs
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .map((item) => item.trim().slice(0, 500))
        .slice(0, 5)
    : [];

  if (isDemoMode) {
    return jsonOk({ demo: true, notice: '데모 모드에서는 실제 신청이 저장되지 않습니다.' });
  }

  const auth = await authenticate();
  if (!auth) return jsonError('로그인이 필요합니다.', 401);

  const { supabase, profile } = auth;

  if (profile.role === 'admin') {
    return jsonError('관리자 계정으로는 입점 신청을 할 수 없습니다.', 403);
  }
  if (profile.is_permanently_banned) {
    return jsonError('영구 정지된 계정은 다시 신청할 수 없습니다. 운영팀에 문의해 주세요.', 403);
  }
  if (profile.dealer_status === 'approved') {
    return jsonError('이미 승인된 딜러입니다.', 400);
  }

  const { data, error } = await supabase
    .from('profiles')
    .update({
      role: 'dealer',
      dealer_status: 'pending',
      business_name: businessName,
      business_number: businessNumber,
      representative_name: representativeName,
      store_address: storeAddress || null,
      sns_url: snsUrl || null,
      shop_url: shopUrl || null,
      store_photos: docs,
      applied_at: new Date().toISOString(),
      approved_at: null
    })
    .eq('id', profile.id)
    .select('id, role, dealer_status')
    .single();

  if (error || !data) {
    console.error('[boda:dealer-apply]', error);
    const message = supabaseErrorMessage(error, '입점 신청에 실패했습니다.');
    return jsonError(
      message.includes('duplicate') || message.includes('unique')
        ? '이미 등록된 사업자등록번호입니다. 운영팀에 문의해 주세요.'
        : message,
      400
    );
  }

  if (data.role !== 'dealer' || data.dealer_status !== 'pending') {
    return jsonError('현재 계정 상태에서는 입점 신청을 처리할 수 없습니다.', 409);
  }

  return jsonOk({ id: data.id, status: data.dealer_status }, 201);
}
