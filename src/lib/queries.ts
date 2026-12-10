/**
 * 서버 전용 데이터 접근 계층.
 * - Supabase 연결 시: RLS 가 적용된 사용자 세션으로 조회
 * - DEMO 모드: lib/demo.ts 목업 반환
 */
import { isDemoMode } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { num } from '@/lib/format';
import {
  DEMO_ADMIN,
  DEMO_CONSUMER,
  DEMO_DEALER,
  DEMO_DEALER_2,
  DEMO_DEALER_3,
  DEMO_DEALER_BANNED,
  DEMO_DEALER_PENDING,
  DEMO_DEALER_RISK,
  demoArchive,
  demoAuctions,
  demoBids,
  demoDepreciations,
  demoDisputes,
  demoPublicFeed
} from '@/lib/demo';
import type {
  ArchiveFeedItem,
  Auction,
  Bid,
  BidWithAuction,
  DepreciationRequest,
  DepreciationWithAuction,
  Dispute,
  Profile,
  PublicAuctionFeedItem
} from '@/lib/types';

type Db = ReturnType<typeof createSupabaseServerClient>;

export type ViewerArea = 'shop' | 'partner' | 'admin';

export interface AdminOverview {
  pendingDealers: number;
  approvedDealers: number;
  bannedDealers: number;
  liveAuctions: number;
  completedAuctions: number;
  openDisputes: number;
  bidsToday: number;
}

function db(): Db | null {
  if (isDemoMode) return null;
  return createSupabaseServerClient();
}

function logError(scope: string, error: unknown) {
  const message =
    typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message: unknown }).message)
      : String(error);
  console.error(`[boda:${scope}]`, message);
}

/* ── 프로필 / 뷰어 ─────────────────────────────────────────── */

export async function getProfileById(id: string, client?: Db): Promise<Profile | null> {
  const supabase = client ?? db();
  if (!supabase) {
    if (id === DEMO_DEALER.id) return DEMO_DEALER;
    if (id === DEMO_ADMIN.id) return DEMO_ADMIN;
    return DEMO_CONSUMER;
  }
  const { data, error } = await supabase.from('profiles').select('*').eq('id', id).maybeSingle();
  if (error) {
    logError('profile', error);
    return null;
  }
  return (data as Profile | null) ?? null;
}

export async function getViewer(area: ViewerArea = 'shop'): Promise<Profile | null> {
  const supabase = db();
  if (!supabase) {
    if (area === 'admin') return DEMO_ADMIN;
    if (area === 'partner') return DEMO_DEALER;
    return DEMO_CONSUMER;
  }

  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) return null;
  return getProfileById(user.id, supabase);
}

/* ── 경매 ─────────────────────────────────────────────────── */

const AUCTION_DETAIL_SELECT = [
  '*',
  'seller:profiles!auctions_seller_id_fkey(id, display_name, role, phone, business_name, dealer_status, rating, success_rate, total_awards, completed_deals, is_permanently_banned)',
  'bids(*, dealer:profiles!bids_dealer_id_fkey(id, display_name, business_name, phone, dealer_status, rating, total_awards, completed_deals, success_rate, is_permanently_banned))'
].join(', ');

/** 소비자: 내 경매 목록 (입찰 요약 포함) */
export async function getMyAuctions(sellerId: string): Promise<Auction[]> {
  const supabase = db();
  if (!supabase) {
    return demoAuctions().filter((auction) => auction.seller_id === sellerId);
  }

  const { data, error } = await supabase
    .from('auctions')
    .select(
      '*, bids(id, amount_krw, status, dealer_id, submitted_at, dealer:profiles!bids_dealer_id_fkey(id, display_name, business_name, rating, success_rate))'
    )
    .eq('seller_id', sellerId)
    .order('created_at', { ascending: false });

  if (error) {
    logError('my-auctions', error);
    return [];
  }
  return (data as unknown as Auction[]) ?? [];
}

/** 소비자: 단일 경매 상세 (판매자 본인 확인은 호출부에서) */
export async function getAuctionDetail(id: string): Promise<Auction | null> {
  const supabase = db();
  if (!supabase) {
    return demoAuctions().find((auction) => auction.id === id) ?? null;
  }

  const { data, error } = await supabase
    .from('auctions')
    .select(AUCTION_DETAIL_SELECT)
    .eq('id', id)
    .maybeSingle();

  if (error) {
    logError('auction-detail', error);
    return null;
  }
  if (!data) return null;

  const auction = data as unknown as Auction;
  if (auction.bids) {
    auction.bids = [...auction.bids].sort((a, b) => num(b.amount_krw) - num(a.amount_krw));
  }
  return auction;
}

/** 파트너: 실시간 매입 경매장 */
export async function getLiveHall(): Promise<Auction[]> {
  const supabase = db();
  if (!supabase) {
    return demoAuctions()
      .filter((auction) => auction.status === 'live')
      .sort((a, b) => new Date(a.ends_at).getTime() - new Date(b.ends_at).getTime());
  }

  const { data, error } = await supabase
    .from('auctions')
    .select('*, bids(id, dealer_id, status)')
    .eq('status', 'live')
    .gt('ends_at', new Date().toISOString())
    .order('ends_at', { ascending: true });

  if (error) {
    logError('live-hall', error);
    return [];
  }
  return (data as unknown as Auction[]) ?? [];
}

/** 파트너: 내 입찰 내역 (+ 경매 정보) */
export async function getMyBids(dealerId: string): Promise<BidWithAuction[]> {
  const supabase = db();
  if (!supabase) {
    return demoBids()
      .filter((bid) => bid.dealer_id === dealerId)
      .map((bid) => ({
        ...bid,
        auction: demoAuctions().find((auction) => auction.id === bid.auction_id) ?? null
      }))
      .sort((a, b) => new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime());
  }

  const { data, error } = await supabase
    .from('bids')
    .select('*, auction:auctions!bids_auction_id_fkey(*, seller:profiles!auctions_seller_id_fkey(id, display_name))')
    .eq('dealer_id', dealerId)
    .order('submitted_at', { ascending: false });

  if (error) {
    logError('my-bids', error);
    return [];
  }
  return (data as unknown as BidWithAuction[]) ?? [];
}

/* ── 감가 ─────────────────────────────────────────────────── */

export async function getSellerDepreciations(sellerId: string): Promise<DepreciationWithAuction[]> {
  const supabase = db();
  if (!supabase) {
    return demoDepreciations()
      .filter((request) => request.seller_id === sellerId)
      .map((request) => ({
        ...request,
        auction: demoAuctions().find((auction) => auction.id === request.auction_id) ?? null
      }));
  }

  const { data, error } = await supabase
    .from('depreciation_requests')
    .select('*, auction:auctions!depreciation_requests_auction_id_fkey(*), dealer:profiles!depreciation_requests_dealer_id_fkey(id, display_name, business_name, rating, success_rate)')
    .eq('seller_id', sellerId)
    .order('requested_at', { ascending: false });

  if (error) {
    logError('seller-depreciations', error);
    return [];
  }
  return (data as unknown as DepreciationWithAuction[]) ?? [];
}

export async function getDealerDepreciations(dealerId: string): Promise<DepreciationWithAuction[]> {
  const supabase = db();
  if (!supabase) {
    return demoDepreciations()
      .filter((request) => request.dealer_id === dealerId)
      .map((request) => ({
        ...request,
        auction: demoAuctions().find((auction) => auction.id === request.auction_id) ?? null
      }));
  }

  const { data, error } = await supabase
    .from('depreciation_requests')
    .select('*, auction:auctions!depreciation_requests_auction_id_fkey(*)')
    .eq('dealer_id', dealerId)
    .order('requested_at', { ascending: false });

  if (error) {
    logError('dealer-depreciations', error);
    return [];
  }
  return (data as unknown as DepreciationWithAuction[]) ?? [];
}

/* ── 공개 피드 ────────────────────────────────────────────── */

export async function getPublicFeed(): Promise<PublicAuctionFeedItem[]> {
  const supabase = db();
  if (!supabase) return demoPublicFeed();

  const { data, error } = await supabase
    .from('public_auction_feed')
    .select('*')
    .order('ends_at', { ascending: true })
    .limit(6);

  if (error) {
    logError('public-feed', error);
    return [];
  }
  return (data as unknown as PublicAuctionFeedItem[]) ?? [];
}

export async function getArchive(): Promise<ArchiveFeedItem[]> {
  const supabase = db();
  if (!supabase) return demoArchive();

  const { data, error } = await supabase
    .from('public_archive_feed')
    .select('*')
    .order('completed_at', { ascending: false })
    .limit(6);

  if (error) {
    logError('archive', error);
    return [];
  }
  return (data as unknown as ArchiveFeedItem[]) ?? [];
}

/* ── 관리자 ───────────────────────────────────────────────── */

export async function getAdminOverview(): Promise<AdminOverview> {
  const supabase = db();
  if (!supabase) {
    const auctions = demoAuctions();
    return {
      pendingDealers: 1,
      approvedDealers: 4,
      bannedDealers: 1,
      liveAuctions: auctions.filter((auction) => auction.status === 'live').length,
      completedAuctions: auctions.filter((auction) => auction.status === 'completed').length,
      openDisputes: demoDisputes().filter((dispute) => dispute.status !== 'resolved' && dispute.status !== 'dismissed').length,
      bidsToday: 7
    };
  }

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [pending, approved, banned, live, completed, disputes, bidsToday] = await Promise.all([
    supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'dealer').eq('dealer_status', 'pending'),
    supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'dealer').eq('dealer_status', 'approved'),
    supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('is_permanently_banned', true),
    supabase.from('auctions').select('*', { count: 'exact', head: true }).eq('status', 'live'),
    supabase.from('auctions').select('*', { count: 'exact', head: true }).eq('status', 'completed'),
    supabase.from('disputes').select('*', { count: 'exact', head: true }).in('status', ['open', 'reviewing']),
    supabase.from('bids').select('*', { count: 'exact', head: true }).gte('submitted_at', todayStart.toISOString())
  ]);

  return {
    pendingDealers: pending.count ?? 0,
    approvedDealers: approved.count ?? 0,
    bannedDealers: banned.count ?? 0,
    liveAuctions: live.count ?? 0,
    completedAuctions: completed.count ?? 0,
    openDisputes: disputes.count ?? 0,
    bidsToday: bidsToday.count ?? 0
  };
}

export async function getDealerApplications(): Promise<Profile[]> {
  const supabase = db();
  if (!supabase) return [DEMO_DEALER_PENDING];

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('role', 'dealer')
    .eq('dealer_status', 'pending')
    .order('applied_at', { ascending: true });

  if (error) {
    logError('dealer-applications', error);
    return [];
  }
  return (data as Profile[]) ?? [];
}

export async function getDealerMonitor(): Promise<Profile[]> {
  const supabase = db();
  if (!supabase) return [DEMO_DEALER_BANNED, DEMO_DEALER_RISK, DEMO_DEALER_3, DEMO_DEALER_2, DEMO_DEALER];

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('role', 'dealer')
    .order('success_rate', { ascending: true });

  if (error) {
    logError('dealer-monitor', error);
    return [];
  }
  return (data as Profile[]) ?? [];
}

export async function getDisputes(): Promise<Dispute[]> {
  const supabase = db();
  if (!supabase) return demoDisputes();

  const { data, error } = await supabase
    .from('disputes')
    .select(
      '*, reporter:profiles!disputes_reporter_id_fkey(id, display_name, role, business_name), target:profiles!disputes_target_id_fkey(id, display_name, role, business_name)'
    )
    .order('created_at', { ascending: false });

  if (error) {
    logError('disputes', error);
    return [];
  }
  return (data as unknown as Dispute[]) ?? [];
}

/* ── 스토리지 ─────────────────────────────────────────────── */

/** 비공개 버킷(사업자 서류)의 임시 열람 URL */
export async function getSignedDocUrls(paths: string[]): Promise<Record<string, string>> {
  const supabase = db();
  if (!supabase || paths.length === 0) return {};

  const { data, error } = await supabase.storage.from('dealer-docs').createSignedUrls(paths, 60 * 60);
  if (error || !data) {
    logError('signed-urls', error);
    return {};
  }

  const result: Record<string, string> = {};
  data.forEach((item) => {
    if (item.path && item.signedUrl) result[item.path] = item.signedUrl;
  });
  return result;
}

/* ── 타입 재노출 (페이지 편의) ────────────────────────────── */
export type { Auction, Bid, DepreciationRequest, Dispute, Profile };
