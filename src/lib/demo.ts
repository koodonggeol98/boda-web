/* ─────────────────────────────────────────────────────────────
   DEMO 데이터 — Supabase 미연결 상태에서 화면·흐름을 검수하기 위한 목업
   실제 운영 데이터가 아닙니다. (isDemoMode 일 때만 사용)
   ───────────────────────────────────────────────────────────── */
import type {
  ArchiveFeedItem,
  Auction,
  Bid,
  DepreciationRequest,
  Dispute,
  Profile,
  PublicAuctionFeedItem
} from '@/lib/types';

const HOUR = 3_600_000;

export function isoFromNow(hours: number): string {
  return new Date(Date.now() + hours * HOUR).toISOString();
}

function daysAgo(days: number): string {
  return new Date(Date.now() - days * 24 * HOUR).toISOString();
}

export const DEMO_CONSUMER: Profile = {
  id: 'demo-consumer-0001',
  role: 'user',
  display_name: '김서연',
  phone: '010-2481-7730',
  email: 'seoyeon@boda.demo',
  business_name: null,
  business_number: null,
  representative_name: null,
  store_address: null,
  store_photos: [],
  sns_url: null,
  shop_url: null,
  dealer_status: 'pending',
  rating: 0,
  total_awards: 0,
  completed_deals: 0,
  success_rate: 0,
  applied_at: null,
  approved_at: null,
  is_permanently_banned: false,
  banned_at: null,
  banned_reason: null,
  created_at: daysAgo(40),
  updated_at: daysAgo(3)
};

export const DEMO_DEALER: Profile = {
  id: 'demo-dealer-0001',
  role: 'dealer',
  display_name: '청담 타임피스',
  phone: '010-3345-8801',
  email: 'owner@cheongdam-timepiece.demo',
  business_name: '청담 타임피스',
  business_number: '211-88-40192',
  representative_name: '박정호',
  store_address: '서울 강남구 청담동 96-12 1층',
  store_photos: [],
  sns_url: 'https://instagram.com/cheongdam_timepiece',
  shop_url: 'https://smartstore.naver.com/cheongdamtimepiece',
  dealer_status: 'approved',
  rating: 4.9,
  total_awards: 38,
  completed_deals: 32,
  success_rate: 84.2,
  applied_at: daysAgo(210),
  approved_at: daysAgo(205),
  is_permanently_banned: false,
  banned_at: null,
  banned_reason: null,
  created_at: daysAgo(215),
  updated_at: daysAgo(2)
};

export const DEMO_DEALER_2: Profile = {
  ...DEMO_DEALER,
  id: 'demo-dealer-0002',
  display_name: '압구정 워치하우스',
  business_name: '압구정 워치하우스',
  business_number: '120-87-91204',
  representative_name: '이도현',
  store_address: '서울 강남구 압구정로 168 2층',
  rating: 4.7,
  total_awards: 25,
  completed_deals: 19,
  success_rate: 76,
  email: 'buy@apgujeong-watch.demo',
  sns_url: null,
  shop_url: 'https://apgujeongwatch.co.kr'
};

export const DEMO_DEALER_3: Profile = {
  ...DEMO_DEALER,
  id: 'demo-dealer-0003',
  display_name: '종로 마스터골드',
  business_name: '종로 마스터골드',
  business_number: '101-24-66310',
  representative_name: '최영식',
  store_address: '서울 종로구 종로 3가 12-4',
  rating: 4.5,
  total_awards: 61,
  completed_deals: 38,
  success_rate: 62.3,
  email: 'gold@mastergold.demo',
  sns_url: null,
  shop_url: null
};

export const DEMO_DEALER_BANNED: Profile = {
  ...DEMO_DEALER,
  id: 'demo-dealer-0004',
  display_name: '강남 럭스매입',
  business_name: '강남 럭스매입',
  business_number: '314-22-88410',
  representative_name: '정민수',
  store_address: '서울 강남구 역삼동 821',
  rating: 2.1,
  total_awards: 4,
  completed_deals: 1,
  success_rate: 25,
  dealer_status: 'suspended',
  is_permanently_banned: true,
  banned_at: daysAgo(9),
  banned_reason: '거래 성사율 30% 미만 — 자동 영구 정지',
  email: 'lux@gangnam-lux.demo',
  sns_url: null,
  shop_url: null
};

export const DEMO_DEALER_RISK: Profile = {
  ...DEMO_DEALER,
  id: 'demo-dealer-0006',
  display_name: '부산 다이아몬드',
  business_name: '부산 다이아몬드',
  business_number: '607-31-55204',
  representative_name: '강민재',
  store_address: '부산 해운대구 센텀중앙로 90 2층',
  rating: 3.2,
  total_awards: 4,
  completed_deals: 1,
  success_rate: 25,
  dealer_status: 'approved',
  email: 'busan@dia.demo',
  sns_url: null,
  shop_url: null
};

export const DEMO_DEALER_PENDING: Profile = {
  ...DEMO_DEALER,
  id: 'demo-dealer-0005',
  display_name: '서초 에이치주얼리',
  business_name: '(주)에이치주얼리',
  business_number: '502-19-77312',
  representative_name: '한지원',
  store_address: '서울 서초구 강남대로 275 3층',
  rating: 0,
  total_awards: 0,
  completed_deals: 0,
  success_rate: 0,
  dealer_status: 'pending',
  applied_at: daysAgo(1),
  approved_at: null,
  email: 'hj@hj-jewelry.demo',
  sns_url: 'https://blog.naver.com/hj_jewelry',
  shop_url: null
};

export const DEMO_ADMIN: Profile = {
  ...DEMO_CONSUMER,
  id: 'demo-admin-0001',
  role: 'admin',
  display_name: '보다 운영팀',
  email: 'admin@boda.demo'
};

export const DEMO_OTHER_SELLER: Profile = {
  ...DEMO_CONSUMER,
  id: 'demo-consumer-0002',
  display_name: '이준호',
  email: 'junho@boda.demo'
};

/* ── 경매 ─────────────────────────────────────────────────── */

export function demoAuctions(): Auction[] {
  const seller = DEMO_CONSUMER;
  const other = DEMO_OTHER_SELLER;

  return [
    {
      id: 'demo-auction-1',
      seller_id: seller.id,
      category: 'watch',
      brand: '롤렉스',
      model_name: '서브마리너 데이트 126610LN',
      reference: 'Ref.126610LN · 41mm · 오이스터스틸 · 2024년 국내 정품',
      produced_year: 2024,
      components: ['보증서', '정품 박스', '여분 링크'],
      condition_note: '미착용급 민트 컨디션. 폴리싱 이력 없음.',
      defects: ['생활 기스'],
      photos: ['/demo/submariner.png'],
      ai_analysis: {
        category: 'watch',
        brand: '롤렉스',
        model: '서브마리너 데이트 126610LN',
        reference: '126610LN',
        estimatedPriceKrw: 17_500_000,
        condition: '미착용급 (민트)',
        checkpoints: ['다이얼 인덱스 정렬 양호', '베젤 회전 120클릭 이상', '브레이슬릿 스트레치 없음'],
        confidence: 0.94,
        source: 'openai'
      },
      guide_price_krw: 17_500_000,
      reserve_price_krw: 16_500_000,
      starts_at: isoFromNow(-24),
      ends_at: isoFromNow(96),
      status: 'live',
      awarded_bid_id: null,
      awarded_at: null,
      completed_at: null,
      canceled_reason: null,
      is_public: true,
      created_at: isoFromNow(-24),
      updated_at: isoFromNow(-2),
      seller,
      bids: [
        {
          id: 'demo-bid-1',
          auction_id: 'demo-auction-1',
          dealer_id: DEMO_DEALER.id,
          amount_krw: 17_400_000,
          memo: '당일 출장 · 즉시 송금',
          status: 'submitted',
          submitted_at: isoFromNow(-18),
          updated_at: isoFromNow(-18),
          dealer: DEMO_DEALER
        },
        {
          id: 'demo-bid-2',
          auction_id: 'demo-auction-1',
          dealer_id: DEMO_DEALER_2.id,
          amount_krw: 17_150_000,
          memo: '검수 후 10분 내 입금',
          status: 'submitted',
          submitted_at: isoFromNow(-9),
          updated_at: isoFromNow(-9),
          dealer: DEMO_DEALER_2
        }
      ]
    },
    {
      id: 'demo-auction-2',
      seller_id: other.id,
      category: 'jewelry',
      brand: '까르띠에',
      model_name: '러브 브레이슬릿 17호',
      reference: '18K 옐로우골드 · 스크류 모티프 · 2023년 구매',
      produced_year: 2023,
      components: ['보증서', '정품 박스'],
      condition_note: '착용 5회 미만. 미세 잔기스만 있음.',
      defects: [],
      photos: ['/demo/cartier-love.png'],
      ai_analysis: {
        category: 'jewelry',
        brand: '까르띠에',
        model: '러브 브레이슬릿',
        reference: 'B6047417',
        estimatedPriceKrw: 6_900_000,
        condition: '매우 양호',
        checkpoints: ['각인 선명', '스크류 나사 2개 모두 동봉', '링크 변형 없음'],
        confidence: 0.91,
        source: 'openai'
      },
      guide_price_krw: 6_900_000,
      reserve_price_krw: null,
      starts_at: isoFromNow(-8),
      ends_at: isoFromNow(64),
      status: 'live',
      awarded_bid_id: null,
      awarded_at: null,
      completed_at: null,
      canceled_reason: null,
      is_public: true,
      created_at: isoFromNow(-8),
      updated_at: isoFromNow(-1),
      seller: other,
      bids: []
    },
    {
      id: 'demo-auction-3',
      seller_id: seller.id,
      category: 'precious_metal',
      brand: '한국금거래소',
      model_name: '순금 24K 골드바 10돈 (37.5g)',
      reference: '999.9‰ · 미개봉 · 감정서 동봉',
      produced_year: null,
      components: ['감정서'],
      condition_note: '포장 미개봉. 실물 즉시 인계 가능.',
      defects: [],
      photos: ['/demo/goldbar.png'],
      ai_analysis: {
        category: 'precious_metal',
        brand: '한국금거래소',
        model: '순금 24K 골드바 37.5g',
        reference: '10돈',
        estimatedPriceKrw: 5_300_000,
        condition: '미개봉 (Mint)',
        checkpoints: ['표면 스크래치 없음', '감정서 번호 일치', '밀봉 상태 양호'],
        confidence: 0.88,
        source: 'openai'
      },
      guide_price_krw: 5_300_000,
      reserve_price_krw: 5_000_000,
      starts_at: isoFromNow(-44),
      ends_at: isoFromNow(28),
      status: 'live',
      awarded_bid_id: null,
      awarded_at: null,
      completed_at: null,
      canceled_reason: null,
      is_public: true,
      created_at: isoFromNow(-44),
      updated_at: isoFromNow(-5),
      seller,
      bids: [
        {
          id: 'demo-bid-3',
          auction_id: 'demo-auction-3',
          dealer_id: DEMO_DEALER_3.id,
          amount_krw: 5_120_000,
          memo: '무감가 당일 매입 · 계좌 이체',
          status: 'submitted',
          submitted_at: isoFromNow(-20),
          updated_at: isoFromNow(-20),
          dealer: DEMO_DEALER_3
        }
      ]
    },
    {
      id: 'demo-auction-4',
      seller_id: other.id,
      category: 'watch',
      brand: '오데마피게',
      model_name: '로열 오크 오토매틱 41mm',
      reference: 'Ref.15500ST · 블루 다이얼 · 2022년',
      produced_year: 2022,
      components: ['보증서', '정품 박스'],
      condition_note: '폴리싱 1회 이력. 케이스 측면 잔기스.',
      defects: ['폴리싱 이력', '생활 기스'],
      photos: [],
      ai_analysis: {
        category: 'watch',
        brand: '오데마피게',
        model: '로열 오크 오토매틱',
        reference: '15500ST',
        estimatedPriceKrw: 34_000_000,
        condition: '양호',
        checkpoints: ['태피스트리 다이얼 패턴 선명', '브레이슬릿 각 마모 경미'],
        confidence: 0.86,
        source: 'fallback'
      },
      guide_price_krw: 34_000_000,
      reserve_price_krw: null,
      starts_at: isoFromNow(-10),
      ends_at: isoFromNow(110),
      status: 'live',
      awarded_bid_id: null,
      awarded_at: null,
      completed_at: null,
      canceled_reason: null,
      is_public: true,
      created_at: isoFromNow(-10),
      updated_at: isoFromNow(-10),
      seller: other,
      bids: []
    },
    {
      id: 'demo-auction-5',
      seller_id: other.id,
      category: 'watch',
      brand: '롤렉스',
      model_name: '데이토나 116500LN',
      reference: 'Ref.116500LN · 화이트 다이얼 · 2021년',
      produced_year: 2021,
      components: ['보증서', '정품 박스'],
      condition_note: '풀 세트. 폴리싱 없음.',
      defects: [],
      photos: [],
      ai_analysis: null,
      guide_price_krw: 36_000_000,
      reserve_price_krw: null,
      starts_at: daysAgo(9),
      ends_at: daysAgo(8),
      status: 'completed',
      awarded_bid_id: 'demo-bid-5',
      awarded_at: daysAgo(8),
      completed_at: daysAgo(7),
      canceled_reason: null,
      is_public: false,
      created_at: daysAgo(9),
      updated_at: daysAgo(7),
      seller: other,
      bids: []
    },
    {
      id: 'demo-auction-6',
      seller_id: seller.id,
      category: 'jewelry',
      brand: '티파니',
      model_name: '티파니 T 와이어 브레이슬릿 18K',
      reference: '18K 로즈골드 · 2024년 구매',
      produced_year: 2024,
      components: ['보증서', '정품 박스'],
      condition_note: '착용 2회. 새것과 동일.',
      defects: [],
      photos: [],
      ai_analysis: null,
      guide_price_krw: 4_200_000,
      reserve_price_krw: null,
      starts_at: daysAgo(4),
      ends_at: isoFromNow(-1),
      status: 'awarded',
      awarded_bid_id: 'demo-bid-6',
      awarded_at: isoFromNow(-6),
      completed_at: null,
      canceled_reason: null,
      is_public: true,
      created_at: daysAgo(4),
      updated_at: isoFromNow(-6),
      seller,
      bids: [
        {
          id: 'demo-bid-6',
          auction_id: 'demo-auction-6',
          dealer_id: DEMO_DEALER.id,
          amount_krw: 4_050_000,
          memo: '현장 검수 후 정산',
          status: 'selected',
          submitted_at: daysAgo(3),
          updated_at: isoFromNow(-6),
          dealer: DEMO_DEALER
        },
        {
          id: 'demo-bid-7',
          auction_id: 'demo-auction-6',
          dealer_id: DEMO_DEALER_2.id,
          amount_krw: 3_980_000,
          memo: '당일 정산',
          status: 'lost',
          submitted_at: daysAgo(2),
          updated_at: isoFromNow(-6),
          dealer: DEMO_DEALER_2
        }
      ]
    }
  ];
}

export function demoBids(): Bid[] {
  return demoAuctions().flatMap((auction) => auction.bids ?? []);
}

export function demoDepreciations(): DepreciationRequest[] {
  return [
    {
      id: 'demo-dep-1',
      auction_id: 'demo-auction-6',
      bid_id: 'demo-bid-6',
      seller_id: DEMO_CONSUMER.id,
      dealer_id: DEMO_DEALER.id,
      reason: '브레이슬릿 잠금부 내부 미세 마모 확인 (사진 첨부)',
      amount_krw: 350_000,
      original_amount_krw: 4_050_000,
      final_amount_krw: null,
      photo_urls: [],
      note: null,
      status: 'pending',
      requested_at: isoFromNow(-3),
      responded_at: null,
      expires_at: isoFromNow(45),
      dealer: DEMO_DEALER
    }
  ];
}

export function demoDisputes(): Dispute[] {
  return [
    {
      id: 'demo-dispute-1',
      auction_id: 'demo-auction-4',
      reporter_id: DEMO_CONSUMER.id,
      target_id: DEMO_DEALER_2.id,
      category: 'depreciation',
      title: '현장 방문 후 사유 불명 감가 요구',
      description:
        '낙찰 후 방문 검수에서 사진에 없던 하자를 주장하며 120만원 감가를 요구했습니다. 요청 사유가 구체적이지 않습니다.',
      evidence_urls: [],
      status: 'reviewing',
      admin_id: DEMO_ADMIN.id,
      resolution_note: null,
      created_at: daysAgo(2),
      resolved_at: null,
      reporter: DEMO_CONSUMER,
      target: DEMO_DEALER_2
    },
    {
      id: 'demo-dispute-2',
      auction_id: null,
      reporter_id: DEMO_DEALER.id,
      target_id: DEMO_DEALER_BANNED.id,
      category: 'no_show',
      title: '낙찰 후 연락 두절',
      description: '낙찰 후 48시간 내 연락이 닿지 않아 거래가 성사되지 못했습니다.',
      evidence_urls: [],
      status: 'open',
      admin_id: null,
      resolution_note: null,
      created_at: daysAgo(1),
      resolved_at: null,
      reporter: DEMO_DEALER,
      target: DEMO_DEALER_BANNED
    }
  ];
}

export function demoPublicFeed(): PublicAuctionFeedItem[] {
  return demoAuctions()
    .filter((auction) => auction.status === 'live' && auction.is_public)
    .map((auction) => ({
      id: auction.id,
      category: auction.category,
      brand: auction.brand,
      model_name: auction.model_name,
      reference: auction.reference,
      components: auction.components,
      guide_price_krw: auction.guide_price_krw,
      starts_at: auction.starts_at,
      ends_at: auction.ends_at,
      created_at: auction.created_at,
      bid_count: (auction.bids ?? []).length
    }));
}

export function demoArchive(): ArchiveFeedItem[] {
  return [
    {
      id: 'demo-auction-5',
      category: 'watch',
      brand: '롤렉스',
      model_name: '데이토나 116500LN',
      reference: 'Ref.116500LN · 화이트 다이얼',
      final_price_krw: 36_800_000,
      created_at: daysAgo(9),
      completed_at: daysAgo(7),
      duration_hours: 42
    },
    {
      id: 'demo-auction-7',
      category: 'jewelry',
      brand: '까르띠에',
      model_name: '러브 브레이슬릿 18K',
      reference: 'B6047417 · 17호',
      final_price_krw: 6_750_000,
      created_at: daysAgo(14),
      completed_at: daysAgo(13),
      duration_hours: 28
    },
    {
      id: 'demo-auction-8',
      category: 'precious_metal',
      brand: '한국금거래소',
      model_name: '순금 골드바 10돈',
      reference: '999.9‰ · 미개봉',
      final_price_krw: 5_180_000,
      created_at: daysAgo(20),
      completed_at: daysAgo(18),
      duration_hours: 51
    }
  ];
}
