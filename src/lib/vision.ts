/**
 * 시계·주얼리·귀금속 사진 분석.
 * OPENAI_API_KEY 가 있으면 Vision 모델로, 없으면 구조화 규칙 폴백으로 응답합니다.
 * (폴백은 '인식'이 아니라 입력을 돕는 예시 채우기이므로 신뢰도를 낮게 표시합니다)
 */
import { OPENAI_API_KEY, OPENAI_VISION_MODEL } from '@/lib/env';
import type { AnalyzeResult, AuctionCategory } from '@/lib/types';

export interface AnalyzeInput {
  imageDataUrl?: string | null;
  category?: AuctionCategory;
  hint?: string;
  fileName?: string;
}

const SYSTEM_PROMPT = `당신은 명품 시계·주얼리·귀금속 감정 보조 AI입니다.
사진을 보고 브랜드, 모델명, 레퍼런스, 추정 시세(원), 상태, 확인 포인트를 추정합니다.
과장하지 말고, 확실하지 않은 값은 빈 문자열 또는 null 로 두세요.
반드시 아래 JSON 스키마 하나만 출력하세요.
{
  "category": "watch" | "jewelry" | "precious_metal",
  "brand": string,
  "model": string,
  "reference": string,
  "estimatedPriceKrw": number | null,
  "condition": string,
  "checkpoints": string[],
  "confidence": number
}
- estimatedPriceKrw 는 한국 중고 시장 기준 원 단위 정수입니다.
- checkpoints 는 감정·검수 시 확인할 항목 3~5개입니다.
- confidence 는 0~1 사이 숫자입니다.`;

interface RawAnalysis {
  category?: unknown;
  brand?: unknown;
  model?: unknown;
  reference?: unknown;
  estimatedPriceKrw?: unknown;
  condition?: unknown;
  checkpoints?: unknown;
  confidence?: unknown;
}

const CATEGORY_VALUES: AuctionCategory[] = ['watch', 'jewelry', 'precious_metal'];

function asCategory(value: unknown, fallback: AuctionCategory): AuctionCategory {
  return typeof value === 'string' && (CATEGORY_VALUES as string[]).includes(value)
    ? (value as AuctionCategory)
    : fallback;
}

function asString(value: unknown, max = 200): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, max);
}

function asPrice(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) return Math.round(value);
  if (typeof value === 'string') {
    const cleaned = value.replace(/[^0-9]/g, '');
    if (!cleaned) return null;
    const n = Number(cleaned);
    // '1750만원' 처럼 만원 단위로 적힌 경우 보정
    return Number.isFinite(n) ? (n < 100_000 ? n * 10_000 : n) : null;
  }
  return null;
}

function asCheckpoints(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim().slice(0, 120))
    .slice(0, 6);
}

function normalize(raw: RawAnalysis, fallbackCategory: AuctionCategory): AnalyzeResult {
  const checkpoints = asCheckpoints(raw.checkpoints);
  const confidenceRaw = typeof raw.confidence === 'number' ? raw.confidence : Number(raw.confidence ?? 0);

  return {
    category: asCategory(raw.category, fallbackCategory),
    brand: asString(raw.brand, 60),
    model: asString(raw.model, 120),
    reference: asString(raw.reference, 120),
    estimatedPriceKrw: asPrice(raw.estimatedPriceKrw),
    condition: asString(raw.condition, 200),
    checkpoints: checkpoints.length > 0 ? checkpoints : ['정면·측면·각인 사진 추가 촬영 권장'],
    confidence: Number.isFinite(confidenceRaw) ? Math.min(1, Math.max(0, confidenceRaw)) : 0.5,
    source: 'openai'
  };
}

async function callOpenAI(input: AnalyzeInput): Promise<AnalyzeResult | null> {
  const category = input.category ?? 'watch';
  const userText = [
    '첨부한 사진의 명품 아이템을 분석해 JSON 으로만 답하세요.',
    `판매자가 고른 카테고리: ${category}`,
    input.hint ? `판매자 메모: ${input.hint.slice(0, 200)}` : ''
  ]
    .filter(Boolean)
    .join('\n');

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: OPENAI_VISION_MODEL,
      temperature: 0.2,
      max_tokens: 700,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: [
            { type: 'text', text: userText },
            { type: 'image_url', image_url: { url: input.imageDataUrl, detail: 'high' } }
          ]
        }
      ]
    }),
    signal: AbortSignal.timeout(25_000)
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    console.error('[boda:vision] OpenAI 오류', response.status, detail.slice(0, 300));
    return null;
  }

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = payload.choices?.[0]?.message?.content;
  if (!content) return null;

  let parsed: RawAnalysis;
  try {
    parsed = JSON.parse(content) as RawAnalysis;
  } catch {
    console.error('[boda:vision] JSON 파싱 실패');
    return null;
  }

  const result = normalize(parsed, category);
  if (!result.brand && !result.model) return null;
  return result;
}

interface Preset {
  keywords: RegExp;
  category: AuctionCategory;
  brand: string;
  model: string;
  reference: string;
  price: number;
  condition: string;
  checkpoints: string[];
}

const PRESETS: Preset[] = [
  {
    keywords: /rolex|submariner|롤렉스|섭마|126610/i,
    category: 'watch',
    brand: '롤렉스',
    model: '서브마리너 데이트 41mm',
    reference: '126610LN',
    price: 17_500_000,
    condition: '미착용급 민트 컨디션 (사진 기준)',
    checkpoints: ['다이얼 인덱스 정렬', '베젤 회전 클릭감', '브레이슬릿 스트레치', '보증서 레퍼런스 일치']
  },
  {
    keywords: /datejust|데이저스트|126234/i,
    category: 'watch',
    brand: '롤렉스',
    model: '데이트저스트 36 플루티드 쥬빌리',
    reference: '126234',
    price: 14_200_000,
    condition: '생활 기스 외 찍힘 없음 (사진 기준)',
    checkpoints: ['플루티드 베젤 마모', '쥬빌리 밴드 늘어남', '용두 나사 결합', '정품 박스 구성']
  },
  {
    keywords: /daytona|데이토나|116500/i,
    category: 'watch',
    brand: '롤렉스',
    model: '데이토나 크로노그래프',
    reference: '116500LN',
    price: 36_000_000,
    condition: '풀 세트 양호 (사진 기준)',
    checkpoints: ['크로노그래프 리셋', '베젤 인덱스 마모', '다이얼 오리지널 여부', '보증서 날짜']
  },
  {
    keywords: /cartier|까르띠에|love|러브/i,
    category: 'jewelry',
    brand: '까르띠에',
    model: '러브 브레이슬릿 18K',
    reference: 'B6047417',
    price: 6_900_000,
    condition: '착용감 적은 양호 상태 (사진 기준)',
    checkpoints: ['내부 각인 선명도', '스크류 나사 동봉', '링크 변형', '정품 보증서']
  },
  {
    keywords: /tiffany|티파니|t wire/i,
    category: 'jewelry',
    brand: '티파니',
    model: 'T 와이어 브레이슬릿 18K',
    reference: 'T-Wire',
    price: 4_200_000,
    condition: '착용 2회 이내 (사진 기준)',
    checkpoints: ['각인 확인', '링크 마모', '정품 케이스', '구매 영수증']
  },
  {
    keywords: /ap |audemars|오데마|royal oak|로열오크/i,
    category: 'watch',
    brand: '오데마피게',
    model: '로열 오크 오토매틱 41mm',
    reference: '15500ST',
    price: 34_000_000,
    condition: '폴리싱 이력 확인 필요',
    checkpoints: ['태피스트리 다이얼', '브레이슬릿 각 마모', '케이스 두께(폴리싱)', '보증서']
  },
  {
    keywords: /gold|골드바|금괴|24k|순금|금/i,
    category: 'precious_metal',
    brand: '한국금거래소',
    model: '순금 24K 골드바',
    reference: '999.9‰',
    price: 5_300_000,
    condition: '미개봉 상태 (사진 기준)',
    checkpoints: ['감정서 번호 일치', '밀봉 상태', '표면 스크래치', '중량 확인']
  }
];

function fallbackByCategory(category: AuctionCategory): Preset {
  if (category === 'jewelry') {
    return {
      keywords: /./,
      category,
      brand: '',
      model: '',
      reference: '',
      price: 5_000_000,
      condition: '사진으로 확인된 외관 상태를 직접 확인해 주세요.',
      checkpoints: ['내부 각인', '스톤 탈락 여부', '링크·잠금부 마모', '보증서·케이스 구성']
    };
  }
  if (category === 'precious_metal') {
    return {
      keywords: /./,
      category,
      brand: '',
      model: '',
      reference: '',
      price: 5_000_000,
      condition: '중량과 순도 확인이 필요합니다.',
      checkpoints: ['감정서', '중량', '순도 각인', '밀봉 상태']
    };
  }
  return {
    keywords: /./,
    category,
    brand: '',
    model: '',
    reference: '',
    price: 10_000_000,
    condition: '사진으로 확인된 외관 상태를 직접 확인해 주세요.',
    checkpoints: ['다이얼·베젤 상태', '브레이슬릿 늘어남', '용두·크라운 조작', '보증서·박스 구성']
  };
}

export function fallbackAnalysis(input: AnalyzeInput): AnalyzeResult {
  const category = input.category ?? 'watch';
  const haystack = `${input.fileName ?? ''} ${input.hint ?? ''}`;
  const matched = PRESETS.find((preset) => preset.keywords.test(haystack));
  const preset = matched ?? fallbackByCategory(category);

  return {
    category: preset.category,
    brand: preset.brand,
    model: preset.model,
    reference: preset.reference,
    estimatedPriceKrw: matched ? preset.price : null,
    condition: preset.condition,
    checkpoints: preset.checkpoints,
    confidence: matched ? 0.42 : 0.2,
    source: 'fallback',
    note: matched
      ? 'OpenAI 키가 없어 파일명·메모 단서로 예시를 채웠습니다. AI 자동 인식은 OPENAI_API_KEY 설정 후 동작합니다.'
      : 'OpenAI 키가 없어 일반 가이드만 채웠습니다. 브랜드·모델명을 직접 입력해 주세요.'
  };
}

export async function analyzeWatchImage(input: AnalyzeInput): Promise<AnalyzeResult> {
  if (OPENAI_API_KEY && input.imageDataUrl) {
    try {
      const result = await callOpenAI(input);
      if (result) return result;
    } catch (error) {
      console.error('[boda:vision] 분석 실패', error);
    }
  }
  return fallbackAnalysis(input);
}
