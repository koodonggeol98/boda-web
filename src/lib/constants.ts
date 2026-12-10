import type {
  AuctionCategory,
  AuctionStatus,
  BidStatus,
  DealerStatus,
  DepreciationStatus,
  DisputeCategory,
  DisputeStatus
} from '@/lib/types';

/** 경매는 최대 120시간 (5일) */
export const MAX_AUCTION_HOURS = 120;

/** 선택 가능한 경매 기간 */
export const AUCTION_HOURS = [24, 48, 72, 120] as const;

/** 거래 성사율 영구 정지 기준 */
export const MIN_SUCCESS_RATE = 30;

/** 성사율 산정에 필요한 최소 낙찰 건수 (노이즈 방지) */
export const MIN_AWARDS_FOR_BAN = 3;

/** 사진 업로드 최대 장수 */
export const MAX_PHOTOS = 6;

/** 업로드 허용 용량 (장당) */
export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

export const STORAGE_BUCKET_AUCTIONS = 'auction-photos';
export const STORAGE_BUCKET_DEALER_DOCS = 'dealer-docs';

export const CATEGORY_LABEL: Record<AuctionCategory, string> = {
  watch: '시계',
  jewelry: '주얼리',
  precious_metal: '귀금속'
};

export const CATEGORY_EMOJI: Record<AuctionCategory, string> = {
  watch: '⌚',
  jewelry: '💍',
  precious_metal: '🪙'
};

export const CATEGORY_DESCRIPTION: Record<AuctionCategory, string> = {
  watch: '롤렉스·파텍·오데마피게 등 하이엔드 워치',
  jewelry: '까르띠에·티파니·불가리 등 파인 주얼리',
  precious_metal: '골드바·금괴·은괴 등 투자성 귀금속'
};

export const AUCTION_STATUS_LABEL: Record<AuctionStatus, string> = {
  live: '진행 중',
  awarded: '낙찰 완료',
  completed: '거래 완료',
  expired: '기간 만료',
  canceled: '거래 결렬'
};

export const BID_STATUS_LABEL: Record<BidStatus, string> = {
  submitted: '입찰 유효',
  selected: '낙찰',
  lost: '미낙찰',
  withdrawn: '철회'
};

export const DEALER_STATUS_LABEL: Record<DealerStatus, string> = {
  pending: '심사 대기',
  approved: '입점 승인',
  rejected: '입점 반려',
  suspended: '이용 정지'
};

export const DEPRECIATION_STATUS_LABEL: Record<DepreciationStatus, string> = {
  pending: '승인 대기',
  approved: '승인',
  rejected: '거절',
  expired: '응답 만료'
};

export const DISPUTE_STATUS_LABEL: Record<DisputeStatus, string> = {
  open: '접수',
  reviewing: '조사 중',
  resolved: '처리 완료',
  dismissed: '기각'
};

export const DISPUTE_CATEGORY_LABEL: Record<DisputeCategory, string> = {
  depreciation: '감가 분쟁',
  no_show: '거래 불이행',
  payment: '정산 지연',
  counterfeit: '위조·가품 의심',
  abuse: '비매너',
  other: '기타'
};

/** 감가 요청 응답 제한 시간 */
export const DEPRECIATION_RESPONSE_HOURS = 48;

/** 소비자 등록 시 고를 수 있는 구성품 */
export const COMPONENT_OPTIONS = [
  '보증서',
  '정품 박스',
  '여분 링크',
  '감정서',
  '구매 영수증',
  '정품 케이스',
  '단품'
] as const;

/** 하자·상태 체크포인트 */
export const DEFECT_OPTIONS = [
  '생활 기스',
  '폴리싱 이력',
  '유리 흠집',
  '베젤 마모',
  '줄 늘어남',
  '각인 흔적',
  '부속품 결손',
  '침수 이력'
] as const;

export const CATEGORIES: AuctionCategory[] = ['watch', 'jewelry', 'precious_metal'];

export interface NavItem {
  href: string;
  label: string;
}

export const NAV: Record<'shop' | 'partner' | 'admin', NavItem[]> = {
  shop: [
    { href: '/', label: '홈' },
    { href: '/sell', label: '경매 등록' },
    { href: '/my', label: '내 경매' }
  ],
  partner: [
    { href: '/partner/hall', label: '경매장' },
    { href: '/partner/bids', label: '내 입찰' },
    { href: '/partner', label: '입점 안내' }
  ],
  admin: [
    { href: '/admin', label: '대시보드' },
    { href: '/admin/dealers', label: '딜러 심사' },
    { href: '/admin/disputes', label: '분쟁 관리' }
  ]
};
