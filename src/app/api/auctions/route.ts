import { jsonError, jsonOk, readJson, supabaseErrorMessage } from '@/lib/api';
import { AUCTION_HOURS, CATEGORIES, MAX_AUCTION_HOURS, MAX_PHOTOS } from '@/lib/constants';
import { isDemoMode } from '@/lib/env';
import { authenticate } from '@/lib/route-auth';
import type { AiAnalysis, AuctionCategory } from '@/lib/types';

interface CreateAuctionBody {
  category?: unknown;
  brand?: unknown;
  modelName?: unknown;
  reference?: unknown;
  guidePriceKrw?: unknown;
  reservePriceKrw?: unknown;
  components?: unknown;
  defects?: unknown;
  conditionNote?: unknown;
  producedYear?: unknown;
  photos?: unknown;
  hours?: unknown;
  aiAnalysis?: unknown;
}

function stringArray(value: unknown, max: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim().slice(0, 60))
    .slice(0, max);
}

function positiveInt(value: unknown): number | null {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
}

/** POST /api/auctions — 소비자 경매 등록 */
export async function POST(request: Request) {
  const body = await readJson<CreateAuctionBody>(request);

  if (!body) return jsonError('요청 본문을 읽을 수 없습니다.', 400);

  const category = typeof body.category === 'string' && (CATEGORIES as string[]).includes(body.category)
    ? (body.category as AuctionCategory)
    : null;
  const brand = typeof body.brand === 'string' ? body.brand.trim() : '';
  const modelName = typeof body.modelName === 'string' ? body.modelName.trim() : '';
  const hours = Number(body.hours);

  if (!category) return jsonError('카테고리(시계·주얼리·귀금속)를 선택해 주세요.', 400);
  if (!brand || brand.length > 60) return jsonError('브랜드를 확인해 주세요.', 400);
  if (!modelName || modelName.length > 120) return jsonError('모델명을 확인해 주세요.', 400);
  if (!(AUCTION_HOURS as readonly number[]).includes(hours)) {
    return jsonError(`경매 기간은 24·48·72·${MAX_AUCTION_HOURS}시간 중 하나여야 합니다.`, 400);
  }

  const photos = Array.isArray(body.photos)
    ? body.photos
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .map((item) => item.trim().slice(0, 500))
        .slice(0, MAX_PHOTOS)
    : [];

  const components = stringArray(body.components, 10);
  const defects = stringArray(body.defects, 10);
  const reference = typeof body.reference === 'string' ? body.reference.trim().slice(0, 120) : '';
  const conditionNote = typeof body.conditionNote === 'string' ? body.conditionNote.trim().slice(0, 1000) : '';
  const guidePriceKrw = positiveInt(body.guidePriceKrw);
  const reservePriceKrw = positiveInt(body.reservePriceKrw);
  const producedYearRaw = positiveInt(body.producedYear);
  const producedYear =
    producedYearRaw && producedYearRaw >= 1900 && producedYearRaw <= new Date().getFullYear() + 1
      ? producedYearRaw
      : null;

  const aiAnalysis =
    body.aiAnalysis && typeof body.aiAnalysis === 'object'
      ? (JSON.parse(JSON.stringify(body.aiAnalysis)) as AiAnalysis)
      : null;

  if (isDemoMode) {
    return jsonOk({ demo: true, notice: '데모 모드에서는 실제로 저장되지 않습니다.' });
  }

  const auth = await authenticate();
  if (!auth) return jsonError('로그인이 필요합니다.', 401);

  const { supabase, profile } = auth;

  if (profile.role === 'admin') {
    return jsonError('관리자 계정으로는 경매를 등록할 수 없습니다.', 403);
  }

  const startsAt = new Date();
  const endsAt = new Date(startsAt.getTime() + hours * 3_600_000);

  const { data, error } = await supabase
    .from('auctions')
    .insert({
      seller_id: profile.id,
      category,
      brand,
      model_name: modelName,
      reference: reference || null,
      produced_year: producedYear,
      components,
      condition_note: conditionNote || null,
      defects,
      photos,
      ai_analysis: aiAnalysis ?? {},
      guide_price_krw: guidePriceKrw,
      reserve_price_krw: reservePriceKrw,
      starts_at: startsAt.toISOString(),
      ends_at: endsAt.toISOString(),
      status: 'live',
      is_public: true
    })
    .select('id')
    .single();

  if (error || !data) {
    console.error('[boda:auctions]', error);
    return jsonError(supabaseErrorMessage(error, '경매 등록에 실패했습니다.'), 400);
  }

  return jsonOk({ id: data.id as string }, 201);
}
