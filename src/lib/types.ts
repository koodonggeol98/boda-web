/* ─────────────────────────────────────────────────────────────
   BODA 도메인 타입 — supabase/schema.sql 과 1:1 대응
   (컬럼명은 DB 스네이크케이스를 그대로 사용합니다)
   ───────────────────────────────────────────────────────────── */

export type UserRole = 'user' | 'dealer' | 'admin';

export type DealerStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export type AuctionCategory = 'watch' | 'jewelry' | 'precious_metal';

export type AuctionStatus = 'live' | 'awarded' | 'completed' | 'expired' | 'canceled';

export type BidStatus = 'submitted' | 'selected' | 'lost' | 'withdrawn';

export type DepreciationStatus = 'pending' | 'approved' | 'rejected' | 'expired';

export type DisputeStatus = 'open' | 'reviewing' | 'resolved' | 'dismissed';

export type DisputeCategory =
  | 'depreciation'
  | 'no_show'
  | 'payment'
  | 'counterfeit'
  | 'abuse'
  | 'other';

export interface Profile {
  id: string;
  role: UserRole;
  display_name: string;
  phone: string | null;
  email: string | null;
  business_name: string | null;
  business_number: string | null;
  representative_name: string | null;
  store_address: string | null;
  store_photos: string[];
  sns_url: string | null;
  shop_url: string | null;
  dealer_status: DealerStatus;
  rating: number;
  total_awards: number;
  completed_deals: number;
  success_rate: number;
  applied_at: string | null;
  approved_at: string | null;
  is_permanently_banned: boolean;
  banned_at: string | null;
  banned_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface AiAnalysis {
  category?: AuctionCategory;
  brand?: string;
  model?: string;
  reference?: string;
  estimatedPriceKrw?: number | null;
  condition?: string;
  checkpoints?: string[];
  confidence?: number;
  source?: 'openai' | 'fallback';
  analyzedAt?: string;
}

export interface Auction {
  id: string;
  seller_id: string;
  category: AuctionCategory;
  brand: string;
  model_name: string;
  reference: string | null;
  produced_year: number | null;
  components: string[];
  condition_note: string | null;
  defects: string[];
  photos: string[];
  ai_analysis: AiAnalysis | null;
  guide_price_krw: number | null;
  reserve_price_krw: number | null;
  starts_at: string;
  ends_at: string;
  status: AuctionStatus;
  awarded_bid_id: string | null;
  awarded_at: string | null;
  completed_at: string | null;
  canceled_reason: string | null;
  is_public: boolean;
  created_at: string;
  updated_at: string;
  seller?: Profile | null;
  bids?: Bid[];
}

export interface Bid {
  id: string;
  auction_id: string;
  dealer_id: string;
  amount_krw: number;
  memo: string | null;
  status: BidStatus;
  submitted_at: string;
  updated_at: string;
  dealer?: Profile | null;
}

export interface DepreciationRequest {
  id: string;
  auction_id: string;
  bid_id: string | null;
  seller_id: string;
  dealer_id: string;
  reason: string;
  amount_krw: number;
  original_amount_krw: number;
  final_amount_krw: number | null;
  photo_urls: string[];
  note: string | null;
  status: DepreciationStatus;
  requested_at: string;
  responded_at: string | null;
  expires_at: string;
  dealer?: Profile | null;
}

export interface Dispute {
  id: string;
  auction_id: string | null;
  reporter_id: string;
  target_id: string | null;
  category: DisputeCategory;
  title: string;
  description: string;
  evidence_urls: string[];
  status: DisputeStatus;
  admin_id: string | null;
  resolution_note: string | null;
  created_at: string;
  resolved_at: string | null;
  reporter?: Profile | null;
  target?: Profile | null;
}

export interface BidWithAuction extends Bid {
  auction?: Auction | null;
}

export interface DepreciationWithAuction extends DepreciationRequest {
  auction?: Auction | null;
}

/** public_auction_feed 뷰 */
export interface PublicAuctionFeedItem {
  id: string;
  category: AuctionCategory;
  brand: string;
  model_name: string;
  reference: string | null;
  components: string[];
  guide_price_krw: number | null;
  starts_at: string;
  ends_at: string;
  created_at: string;
  bid_count: number;
}

/** public_archive_feed 뷰 */
export interface ArchiveFeedItem {
  id: string;
  category: AuctionCategory;
  brand: string;
  model_name: string;
  reference: string | null;
  final_price_krw: number | null;
  created_at: string;
  completed_at: string | null;
  duration_hours: number | null;
}

/** /api/analyze-watch 응답 */
export interface AnalyzeResult {
  category: AuctionCategory;
  brand: string;
  model: string;
  reference: string;
  estimatedPriceKrw: number | null;
  condition: string;
  checkpoints: string[];
  confidence: number;
  source: 'openai' | 'fallback';
  note?: string;
}

/** /api/* 공통 응답 */
export interface ApiError {
  ok: false;
  error: string;
  demo?: boolean;
}

export interface ApiSuccess {
  ok: true;
  demo?: boolean;
  notice?: string;
}
