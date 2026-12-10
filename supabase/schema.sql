-- ============================================================================
--  BODA (보다) — 시계 · 주얼리 · 귀금속 비공개 매입 경매
--  Supabase Schema v1.0
--
--  실행: Supabase Dashboard → SQL Editor 에서 이 파일 전체를 실행
--  (재실행해도 안전하도록 idempotent 하게 작성되었습니다)
--
--  구성
--   1. 확장 / ENUM
--   2. 테이블 (profiles, auctions, bids, depreciation_requests, disputes)
--   3. 인덱스
--   4. 보안 도우미 함수
--   5. 무결성 트리거 (경매 기간 120시간, 입찰 자격, 보호 컬럼)
--   6. 성사율 계산 · 30% 미만 영구 정지
--   7. RPC (낙찰, 감가 응답, 관리자 심사/제재, 분쟁, 만료 배치)
--   8. RLS 정책 (비공개 입찰: 타 딜러 조회 불가)
--   9. 공개 피드 뷰
--  10. Storage 버킷 + 정책
--  11. Realtime / 권한
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. ENUM
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_type where typname = 'user_role') then
    create type public.user_role as enum ('user', 'dealer', 'admin');
  end if;
  if not exists (select 1 from pg_type where typname = 'dealer_status') then
    create type public.dealer_status as enum ('pending', 'approved', 'rejected', 'suspended');
  end if;
  if not exists (select 1 from pg_type where typname = 'auction_category') then
    create type public.auction_category as enum ('watch', 'jewelry', 'precious_metal');
  end if;
  if not exists (select 1 from pg_type where typname = 'auction_status') then
    create type public.auction_status as enum ('live', 'awarded', 'completed', 'expired', 'canceled');
  end if;
  if not exists (select 1 from pg_type where typname = 'bid_status') then
    create type public.bid_status as enum ('submitted', 'selected', 'lost', 'withdrawn');
  end if;
  if not exists (select 1 from pg_type where typname = 'depreciation_status') then
    create type public.depreciation_status as enum ('pending', 'approved', 'rejected', 'expired');
  end if;
  if not exists (select 1 from pg_type where typname = 'dispute_status') then
    create type public.dispute_status as enum ('open', 'reviewing', 'resolved', 'dismissed');
  end if;
  if not exists (select 1 from pg_type where typname = 'dispute_category') then
    create type public.dispute_category as enum ('depreciation', 'no_show', 'payment', 'counterfeit', 'abuse', 'other');
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 2. 테이블
-- ---------------------------------------------------------------------------

-- 2-1. 프로필 (일반 / 딜러 / 관리자)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'user',
  display_name text not null default '보다 회원',
  phone text,
  email text,

  -- 딜러 사업자 정보
  business_name text,
  business_number text unique,
  representative_name text,
  store_address text,
  store_photos text[] not null default '{}',
  sns_url text,
  shop_url text,

  -- 딜러 심사 · 성과
  dealer_status public.dealer_status not null default 'pending',
  review_note text,
  rating numeric(2, 1) not null default 0 check (rating >= 0 and rating <= 5),
  total_awards integer not null default 0 check (total_awards >= 0),
  completed_deals integer not null default 0 check (completed_deals >= 0),
  success_rate numeric(5, 2) not null default 0 check (success_rate >= 0 and success_rate <= 100),
  applied_at timestamptz,
  approved_at timestamptz,
  is_permanently_banned boolean not null default false,
  banned_at timestamptz,
  banned_reason text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint dealer_fields_when_dealer check (
    role <> 'dealer' or business_name is not null
  )
);

comment on table public.profiles is '회원·딜러·관리자 프로필. 딜러 심사 상태와 거래 성사율을 함께 보관합니다.';
comment on column public.profiles.is_permanently_banned is '거래 성사율 30% 미만(낙찰 3건 이상) 시 자동 true. 관리자 수동 정지도 가능.';

-- 2-2. 경매
create table if not exists public.auctions (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles (id) on delete cascade,
  category public.auction_category not null,
  brand text not null check (length(btrim(brand)) between 1 and 60),
  model_name text not null check (length(btrim(model_name)) between 1 and 120),
  reference text,
  produced_year smallint check (produced_year is null or produced_year between 1900 and 2100),
  components text[] not null default '{}',
  condition_note text,
  defects text[] not null default '{}',
  photos text[] not null default '{}',
  ai_analysis jsonb not null default '{}'::jsonb,
  guide_price_krw bigint check (guide_price_krw is null or guide_price_krw >= 0),
  reserve_price_krw bigint check (reserve_price_krw is null or reserve_price_krw >= 0),

  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  status public.auction_status not null default 'live',
  is_public boolean not null default true,

  awarded_bid_id uuid,
  awarded_at timestamptz,
  completed_at timestamptz,
  canceled_reason text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint auction_window check (ends_at > starts_at and ends_at <= starts_at + interval '120 hours'),
  constraint auction_photo_limit check (array_length(photos, 1) is null or array_length(photos, 1) <= 6)
);

comment on table public.auctions is '판매자 경매. 최대 120시간(5일) 동안 인증 딜러의 비공개 입찰을 받습니다.';
comment on constraint auction_window on public.auctions is '경매는 최대 120시간. DB 레벨에서 강제됩니다.';

-- 2-3. 입찰 (딜러 비공개 입찰)
create table if not exists public.bids (
  id uuid primary key default gen_random_uuid(),
  auction_id uuid not null references public.auctions (id) on delete cascade,
  dealer_id uuid not null references public.profiles (id) on delete cascade,
  amount_krw bigint not null check (amount_krw > 0),
  memo text check (memo is null or length(memo) <= 120),
  status public.bid_status not null default 'submitted',
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint bids_one_per_dealer unique (auction_id, dealer_id)
);

comment on table public.bids is '경매당 딜러 1건의 비공개 입찰. 타 딜러는 RLS 로 조회할 수 없습니다.';

-- 2-4. 감가 요청 (현장 검수 후 판매자 승인)
create table if not exists public.depreciation_requests (
  id uuid primary key default gen_random_uuid(),
  auction_id uuid not null references public.auctions (id) on delete cascade,
  bid_id uuid references public.bids (id) on delete set null,
  seller_id uuid not null references public.profiles (id) on delete cascade,
  dealer_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null check (length(btrim(reason)) between 5 and 300),
  amount_krw bigint not null check (amount_krw > 0),
  original_amount_krw bigint not null check (original_amount_krw > 0),
  final_amount_krw bigint check (final_amount_krw is null or final_amount_krw >= 0),
  photo_urls text[] not null default '{}',
  note text,
  status public.depreciation_status not null default 'pending',
  requested_at timestamptz not null default now(),
  responded_at timestamptz,
  expires_at timestamptz not null default (now() + interval '48 hours'),

  constraint depreciation_amount_valid check (amount_krw < original_amount_krw)
);

comment on table public.depreciation_requests is '낙찰 후 현장 검수 감가 요청. 판매자 승인 전에는 거래가 확정되지 않습니다.';

-- 경매당 대기 중 감가 요청은 1건만
create unique index if not exists depreciation_one_pending
  on public.depreciation_requests (auction_id, dealer_id)
  where status = 'pending';

-- 2-5. 신고 · 분쟁
create table if not exists public.disputes (
  id uuid primary key default gen_random_uuid(),
  auction_id uuid references public.auctions (id) on delete set null,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  target_id uuid references public.profiles (id) on delete set null,
  category public.dispute_category not null default 'other',
  title text not null check (length(btrim(title)) between 1 and 80),
  description text not null check (length(btrim(description)) >= 10),
  evidence_urls text[] not null default '{}',
  status public.dispute_status not null default 'open',
  admin_id uuid references public.profiles (id) on delete set null,
  resolution_note text,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

comment on table public.disputes is '감가 분쟁·거래 불이행·가품 의심 등 신고. 관리자만 상태를 변경합니다.';

-- 2-6. 순환 참조 FK (auctions.awarded_bid_id → bids.id)
do $$
begin
  alter table public.auctions
    add constraint auctions_awarded_bid_fk
    foreign key (awarded_bid_id) references public.bids (id) on delete set null;
exception
  when duplicate_object then null;
end $$;

-- ---------------------------------------------------------------------------
-- 3. 인덱스
-- ---------------------------------------------------------------------------
create index if not exists auctions_status_ends_idx on public.auctions (status, ends_at);
create index if not exists auctions_seller_idx on public.auctions (seller_id, created_at desc);
create index if not exists auctions_public_idx on public.auctions (is_public, status, ends_at);
create index if not exists bids_auction_idx on public.bids (auction_id, amount_krw desc);
create index if not exists bids_dealer_idx on public.bids (dealer_id, submitted_at desc);
create index if not exists depreciation_seller_idx on public.depreciation_requests (seller_id, status);
create index if not exists depreciation_dealer_idx on public.depreciation_requests (dealer_id, status);
create index if not exists disputes_status_idx on public.disputes (status, created_at desc);
create index if not exists profiles_dealer_idx on public.profiles (role, dealer_status, success_rate);

-- ---------------------------------------------------------------------------
-- 4. 보안 도우미 함수 (RLS 재귀 방지를 위해 security definer 사용)
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

create or replace function public.is_approved_dealer(p_profile uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = p_profile
      and p.role = 'dealer'
      and p.dealer_status = 'approved'
      and p.is_permanently_banned = false
  );
$$;

-- 판매자가 해당 딜러의 프로필을 볼 수 있는가 (내 경매에 입찰한 딜러)
create or replace function public.is_my_dealer(p_dealer uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.bids b
    join public.auctions a on a.id = b.auction_id
    where b.dealer_id = p_dealer and a.seller_id = auth.uid()
  );
$$;

create or replace function public.is_auction_seller(p_auction uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.auctions a
    where a.id = p_auction and a.seller_id = auth.uid()
  );
$$;

create or replace function public.auction_seller(p_auction uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select a.seller_id from public.auctions a where a.id = p_auction;
$$;

-- 판매 자격: 일반 회원 또는 승인 딜러이며 영구 정지 아님
create or replace function public.can_sell()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.role in ('user', 'dealer')
      and p.is_permanently_banned = false
  );
$$;

create or replace function public.is_selected_bid(p_bid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.bids b
    where b.id = p_bid and b.dealer_id = auth.uid() and b.status = 'selected'
  );
$$;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- 5. 무결성 트리거
-- ---------------------------------------------------------------------------

-- 5-1. 신규 가입 → 프로필 자동 생성
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name, phone)
  values (
    new.id,
    new.email,
    coalesce(
      nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      '보다 회원'
    ),
    nullif(btrim(new.raw_user_meta_data ->> 'phone'), '')
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 5-2. 경매 기간 120시간 강제 (앱 검증과 별개로 DB 에서도)
create or replace function public.enforce_auction_window()
returns trigger
language plpgsql
as $$
begin
  if new.ends_at <= new.starts_at then
    raise exception '경매 종료 시각은 시작 시각 이후여야 합니다.';
  end if;
  if new.ends_at > new.starts_at + interval '120 hours' then
    raise exception '경매는 최대 120시간까지만 진행할 수 있습니다.';
  end if;
  return new;
end $$;

drop trigger if exists auctions_enforce_window on public.auctions;
create trigger auctions_enforce_window
  before insert or update of starts_at, ends_at on public.auctions
  for each row execute function public.enforce_auction_window();

-- 5-3. 입찰 자격 검증
create or replace function public.enforce_bid_rules()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_auction public.auctions;
  v_dealer public.profiles;
begin
  if coalesce(current_setting('boda.privileged', true), '') = 'true' then
    return new;
  end if;

  select * into v_auction from public.auctions where id = new.auction_id;
  if not found then
    raise exception '경매를 찾을 수 없습니다.';
  end if;

  select * into v_dealer from public.profiles where id = new.dealer_id;
  if not found then
    raise exception '딜러 계정을 찾을 수 없습니다.';
  end if;

  if v_auction.seller_id = new.dealer_id then
    raise exception '본인 경매에는 입찰할 수 없습니다.';
  end if;

  if v_dealer.role <> 'dealer' or v_dealer.dealer_status <> 'approved' then
    raise exception '입점 승인된 딜러만 입찰할 수 있습니다.';
  end if;

  if v_dealer.is_permanently_banned then
    raise exception '영구 정지된 딜러는 입찰할 수 없습니다.';
  end if;

  if v_auction.status <> 'live' then
    raise exception '진행 중인 경매에만 입찰할 수 있습니다.';
  end if;

  if now() >= v_auction.ends_at then
    raise exception '마감된 경매입니다.';
  end if;

  return new;
end $$;

drop trigger if exists bids_enforce_rules on public.bids;
create trigger bids_enforce_rules
  before insert or update of auction_id, dealer_id, amount_krw on public.bids
  for each row execute function public.enforce_bid_rules();

-- 5-4. 프로필 보호 컬럼 (본인이 role·성사율·정지 상태를 바꾸지 못하게)
create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_admin()
     or coalesce(current_setting('boda.privileged', true), '') = 'true'
     or coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role' then
    return new;
  end if;

  if old.role = 'user' and new.role = 'dealer' and new.dealer_status = 'pending' then
    new.rating := old.rating;
    new.total_awards := old.total_awards;
    new.completed_deals := old.completed_deals;
    new.success_rate := old.success_rate;
    new.review_note := old.review_note;
    new.approved_at := old.approved_at;
    new.is_permanently_banned := old.is_permanently_banned;
    new.banned_at := old.banned_at;
    new.banned_reason := old.banned_reason;
    return new;
  end if;

  if old.role = 'dealer' and old.dealer_status in ('pending', 'rejected') and new.dealer_status = 'pending' then
    new.role := 'dealer';
    new.rating := old.rating;
    new.total_awards := old.total_awards;
    new.completed_deals := old.completed_deals;
    new.success_rate := old.success_rate;
    new.review_note := old.review_note;
    new.approved_at := old.approved_at;
    new.is_permanently_banned := old.is_permanently_banned;
    new.banned_at := old.banned_at;
    new.banned_reason := old.banned_reason;
    return new;
  end if;

  new.role := old.role;
  new.dealer_status := old.dealer_status;
  new.rating := old.rating;
  new.total_awards := old.total_awards;
  new.completed_deals := old.completed_deals;
  new.success_rate := old.success_rate;
  new.review_note := old.review_note;
  new.approved_at := old.approved_at;
  new.is_permanently_banned := old.is_permanently_banned;
  new.banned_at := old.banned_at;
  new.banned_reason := old.banned_reason;
  return new;
end $$;

drop trigger if exists profiles_protect_fields on public.profiles;
create trigger profiles_protect_fields
  before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- 5-5. 입찰 보호 (딜러가 스스로 낙찰 상태를 만들지 못하게)
create or replace function public.protect_bid_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_admin()
     or coalesce(current_setting('boda.privileged', true), '') = 'true'
     or coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role' then
    return new;
  end if;

  if new.auction_id <> old.auction_id or new.dealer_id <> old.dealer_id then
    raise exception '입찰 대상은 변경할 수 없습니다.';
  end if;

  if new.status <> old.status then
    if new.status = 'withdrawn' and old.status = 'submitted' then
      null;
    else
      new.status := old.status;
    end if;
  end if;

  return new;
end $$;

drop trigger if exists bids_protect_fields on public.bids;
create trigger bids_protect_fields
  before update on public.bids
  for each row execute function public.protect_bid_fields();

-- 5-6. 경매 보호 (판매자가 낙찰·완료 필드를 임의 변경하지 못하게)
create or replace function public.protect_auction_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_admin()
     or coalesce(current_setting('boda.privileged', true), '') = 'true'
     or coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role' then
    return new;
  end if;

  new.seller_id := old.seller_id;
  new.awarded_bid_id := old.awarded_bid_id;
  new.awarded_at := old.awarded_at;
  new.completed_at := old.completed_at;

  if new.status <> old.status and not (old.status = 'live' and new.status = 'canceled') then
    new.status := old.status;
  end if;

  return new;
end $$;

drop trigger if exists auctions_protect_fields on public.auctions;
create trigger auctions_protect_fields
  before update on public.auctions
  for each row execute function public.protect_auction_fields();

-- 5-7. updated_at 자동 갱신
drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

drop trigger if exists auctions_touch on public.auctions;
create trigger auctions_touch before update on public.auctions
  for each row execute function public.touch_updated_at();

drop trigger if exists bids_touch on public.bids;
create trigger bids_touch before update on public.bids
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- 6. 거래 성사율 계산 · 자동 영구 정지
--    성사율 = (낙찰 후 거래 완료 건수) / (낙찰 건수) × 100
--    낙찰 3건 이상 & 성사율 30% 미만 → is_permanently_banned = true
-- ---------------------------------------------------------------------------
create or replace function public.recalc_dealer_stats(p_dealer uuid)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_awards integer := 0;
  v_completed integer := 0;
  v_rate numeric(5, 2) := 0;
  v_profile public.profiles;
begin
  if p_dealer is null then
    return null;
  end if;

  select count(*) into v_awards
  from public.bids b
  where b.dealer_id = p_dealer and b.status = 'selected';

  select count(*) into v_completed
  from public.bids b
  join public.auctions a on a.id = b.auction_id
  where b.dealer_id = p_dealer
    and b.status = 'selected'
    and a.status = 'completed';

  v_rate := case when v_awards = 0 then 0 else round(v_completed::numeric * 100 / v_awards, 2) end;

  -- 보호 트리거를 통과하기 위한 트랜잭션 로컬 플래그
  perform set_config('boda.privileged', 'true', true);

  update public.profiles p
  set
    total_awards = v_awards,
    completed_deals = v_completed,
    success_rate = v_rate,
    is_permanently_banned = p.is_permanently_banned or (v_awards >= 3 and v_rate < 30),
    banned_at = coalesce(p.banned_at, case when v_awards >= 3 and v_rate < 30 then now() end),
    banned_reason = coalesce(p.banned_reason, case when v_awards >= 3 and v_rate < 30 then '거래 성사율 30% 미만 — 자동 영구 정지' end),
    dealer_status = case
      when p.is_permanently_banned or (v_awards >= 3 and v_rate < 30) then 'suspended'::public.dealer_status
      else p.dealer_status
    end,
    updated_at = now()
  where p.id = p_dealer
  returning * into v_profile;

  return v_profile;
end $$;

-- 경매 상태 변경 시 낙찰 딜러 재계산
create or replace function public.trg_auction_stats()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_dealer uuid;
begin
  if new.awarded_bid_id is not null then
    select dealer_id into v_dealer from public.bids where id = new.awarded_bid_id;
    perform public.recalc_dealer_stats(v_dealer);
  end if;

  if tg_op = 'UPDATE' and old.awarded_bid_id is not null and old.awarded_bid_id is distinct from new.awarded_bid_id then
    select dealer_id into v_dealer from public.bids where id = old.awarded_bid_id;
    perform public.recalc_dealer_stats(v_dealer);
  end if;

  return new;
end $$;

drop trigger if exists auctions_stats_insert on public.auctions;
create trigger auctions_stats_insert
  after insert on public.auctions
  for each row execute function public.trg_auction_stats();

drop trigger if exists auctions_stats_update on public.auctions;
create trigger auctions_stats_update
  after update of status, awarded_bid_id on public.auctions
  for each row execute function public.trg_auction_stats();

-- 입찰 상태 변경 시 해당 딜러 재계산
create or replace function public.trg_bid_stats()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'DELETE' then
    perform public.recalc_dealer_stats(old.dealer_id);
    return old;
  end if;

  perform public.recalc_dealer_stats(new.dealer_id);

  if tg_op = 'UPDATE' and old.dealer_id is distinct from new.dealer_id then
    perform public.recalc_dealer_stats(old.dealer_id);
  end if;

  return new;
end $$;

drop trigger if exists bids_stats_insert on public.bids;
create trigger bids_stats_insert
  after insert on public.bids
  for each row execute function public.trg_bid_stats();

drop trigger if exists bids_stats_update on public.bids;
create trigger bids_stats_update
  after update of status, dealer_id on public.bids
  for each row execute function public.trg_bid_stats();

drop trigger if exists bids_stats_delete on public.bids;
create trigger bids_stats_delete
  after delete on public.bids
  for each row execute function public.trg_bid_stats();

-- ---------------------------------------------------------------------------
-- 7. RPC — 도메인 트랜잭션
-- ---------------------------------------------------------------------------

-- 7-1. 낙찰자 선택 (판매자)
create or replace function public.award_auction(p_auction_id uuid, p_bid_id uuid)
returns public.auctions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_auction public.auctions;
  v_bid public.bids;
begin
  select * into v_auction from public.auctions where id = p_auction_id for update;
  if not found then
    raise exception '경매를 찾을 수 없습니다.';
  end if;

  if v_auction.seller_id <> auth.uid() and not public.is_admin() then
    raise exception '본인 경매에만 낙찰자를 선택할 수 있습니다.';
  end if;

  if v_auction.status not in ('live', 'expired') then
    raise exception '진행 중이거나 마감된 경매에서만 낙찰자를 선택할 수 있습니다.';
  end if;

  select * into v_bid
  from public.bids
  where id = p_bid_id and auction_id = p_auction_id;
  if not found then
    raise exception '해당 경매의 입찰이 아닙니다.';
  end if;

  if v_bid.status = 'withdrawn' then
    raise exception '철회된 입찰은 선택할 수 없습니다.';
  end if;

  perform set_config('boda.privileged', 'true', true);

  update public.bids
  set status = 'lost', updated_at = now()
  where auction_id = p_auction_id and id <> p_bid_id and status = 'submitted';

  update public.bids
  set status = 'selected', updated_at = now()
  where id = p_bid_id;

  update public.auctions
  set status = 'awarded', awarded_bid_id = p_bid_id, awarded_at = now(), updated_at = now()
  where id = p_auction_id
  returning * into v_auction;

  return v_auction;
end $$;

-- 7-2. 감가 요청 응답 (판매자)
--   승인 → 감가 반영 후 거래 완료 / 거절 → 거래 결렬(성사율 산정에 반영)
create or replace function public.respond_depreciation(
  p_request_id uuid,
  p_approve boolean,
  p_note text default null
)
returns public.depreciation_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request public.depreciation_requests;
  v_bid public.bids;
begin
  select * into v_request
  from public.depreciation_requests
  where id = p_request_id
  for update;

  if not found then
    raise exception '감가 요청을 찾을 수 없습니다.';
  end if;

  if v_request.seller_id <> auth.uid() and not public.is_admin() then
    raise exception '판매자만 응답할 수 있습니다.';
  end if;

  if v_request.status <> 'pending' then
    raise exception '이미 처리된 감가 요청입니다.';
  end if;

  perform set_config('boda.privileged', 'true', true);

  if p_approve then
    update public.depreciation_requests
    set status = 'approved',
        final_amount_krw = original_amount_krw - amount_krw,
        note = coalesce(p_note, note),
        responded_at = now()
    where id = p_request_id
    returning * into v_request;

    update public.auctions
    set status = 'completed', completed_at = now(), updated_at = now()
    where id = v_request.auction_id;
  else
    update public.depreciation_requests
    set status = 'rejected',
        note = coalesce(p_note, note),
        responded_at = now()
    where id = p_request_id
    returning * into v_request;

    update public.auctions
    set status = 'canceled',
        canceled_reason = coalesce(p_note, '감가 요청 거절로 거래 결렬'),
        updated_at = now()
    where id = v_request.auction_id;
  end if;

  select * into v_bid from public.bids where id = v_request.bid_id;
  if v_bid.id is not null then
    perform public.recalc_dealer_stats(v_bid.dealer_id);
  end if;

  return v_request;
end $$;

-- 7-3. 입점 심사 (관리자)
create or replace function public.admin_review_dealer(
  p_dealer_id uuid,
  p_approve boolean,
  p_reason text default null
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.profiles;
begin
  if not public.is_admin() then
    raise exception '관리자만 입점 심사를 할 수 있습니다.';
  end if;

  if p_dealer_id = auth.uid() then
    raise exception '본인 계정은 심사할 수 없습니다.';
  end if;

  perform set_config('boda.privileged', 'true', true);

  update public.profiles
  set dealer_status = case when p_approve then 'approved'::public.dealer_status else 'rejected'::public.dealer_status end,
      approved_at = case when p_approve then now() else null end,
      review_note = case when p_approve then null else coalesce(nullif(btrim(p_reason), ''), '입점 기준 미충족') end,
      updated_at = now()
  where id = p_dealer_id and role = 'dealer'
  returning * into v_profile;

  if v_profile.id is null then
    raise exception '딜러 계정을 찾을 수 없습니다.';
  end if;

  return v_profile;
end $$;

-- 7-4. 영구 정지 / 해제 (관리자 수동)
create or replace function public.set_dealer_ban(
  p_dealer_id uuid,
  p_banned boolean,
  p_reason text default null
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.profiles;
begin
  if not public.is_admin() then
    raise exception '관리자만 제재할 수 있습니다.';
  end if;

  perform set_config('boda.privileged', 'true', true);

  update public.profiles
  set is_permanently_banned = p_banned,
      banned_at = case when p_banned then now() else null end,
      banned_reason = case when p_banned then coalesce(nullif(btrim(p_reason), ''), '운영 정책 위반') else null end,
      dealer_status = case
        when p_banned then 'suspended'::public.dealer_status
        when dealer_status = 'suspended' then 'approved'::public.dealer_status
        else dealer_status
      end,
      updated_at = now()
  where id = p_dealer_id and role = 'dealer'
  returning * into v_profile;

  if v_profile.id is null then
    raise exception '딜러 계정을 찾을 수 없습니다.';
  end if;

  return v_profile;
end $$;

-- 7-5. 분쟁 처리 (관리자)
create or replace function public.admin_update_dispute(
  p_dispute_id uuid,
  p_status public.dispute_status,
  p_note text default null
)
returns public.disputes
language plpgsql
security definer
set search_path = public
as $$
declare
  v_dispute public.disputes;
begin
  if not public.is_admin() then
    raise exception '관리자만 분쟁을 처리할 수 있습니다.';
  end if;

  perform set_config('boda.privileged', 'true', true);

  update public.disputes
  set status = p_status,
      resolution_note = coalesce(nullif(btrim(p_note), ''), resolution_note),
      admin_id = auth.uid(),
      resolved_at = case when p_status in ('resolved', 'dismissed') then now() else null end
  where id = p_dispute_id
  returning * into v_dispute;

  if v_dispute.id is null then
    raise exception '분쟁을 찾을 수 없습니다.';
  end if;

  return v_dispute;
end $$;

-- 7-6. 만료 경매 배치 (서비스 롤 / 크론 전용)
create or replace function public.expire_auctions()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer := 0;
begin
  perform set_config('boda.privileged', 'true', true);

  with expired as (
    update public.auctions
    set status = 'expired', updated_at = now()
    where status = 'live' and ends_at <= now()
    returning id
  )
  select count(*) into v_count from expired;

  update public.bids b
  set status = 'lost', updated_at = now()
  where b.status = 'submitted'
    and exists (
      select 1 from public.auctions a
      where a.id = b.auction_id and a.status in ('expired', 'awarded', 'completed')
    );

  update public.depreciation_requests
  set status = 'expired'
  where status = 'pending' and expires_at <= now();

  return v_count;
end $$;

-- ---------------------------------------------------------------------------
-- 8. RLS
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.auctions enable row level security;
alter table public.bids enable row level security;
alter table public.depreciation_requests enable row level security;
alter table public.disputes enable row level security;

-- 8-1. profiles -------------------------------------------------------------
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated
  using (
    id = auth.uid()
    or public.is_admin()
    or public.is_my_dealer(id)
  );

drop policy if exists profiles_insert_self on public.profiles;
create policy profiles_insert_self on public.profiles
  for insert to authenticated
  with check (
    id = auth.uid()
    and role = 'user'
    and dealer_status = 'pending'
    and is_permanently_banned = false
  );

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles
  for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- 8-2. auctions -------------------------------------------------------------
drop policy if exists auctions_select on public.auctions;
create policy auctions_select on public.auctions
  for select to authenticated
  using (
    seller_id = auth.uid()
    or public.is_admin()
    or (public.is_approved_dealer(auth.uid()) and status in ('live', 'awarded', 'completed', 'expired'))
  );

drop policy if exists auctions_insert_self on public.auctions;
create policy auctions_insert_self on public.auctions
  for insert to authenticated
  with check (seller_id = auth.uid() and public.can_sell());

drop policy if exists auctions_update_seller on public.auctions;
create policy auctions_update_seller on public.auctions
  for update to authenticated
  using (seller_id = auth.uid() or public.is_admin())
  with check (seller_id = auth.uid() or public.is_admin());

-- 8-3. bids — 핵심: 딜러는 본인 입찰만, 판매자는 자기 경매 입찰 전체 ----------
drop policy if exists bids_select on public.bids;
create policy bids_select on public.bids
  for select to authenticated
  using (
    dealer_id = auth.uid()
    or public.is_admin()
    or public.is_auction_seller(auction_id)
  );

drop policy if exists bids_insert_dealer on public.bids;
create policy bids_insert_dealer on public.bids
  for insert to authenticated
  with check (
    dealer_id = auth.uid()
    and public.is_approved_dealer(auth.uid())
  );

drop policy if exists bids_update_own on public.bids;
create policy bids_update_own on public.bids
  for update to authenticated
  using (dealer_id = auth.uid())
  with check (dealer_id = auth.uid() and public.is_approved_dealer(auth.uid()));

-- 8-4. depreciation_requests ------------------------------------------------
drop policy if exists depreciation_select on public.depreciation_requests;
create policy depreciation_select on public.depreciation_requests
  for select to authenticated
  using (
    seller_id = auth.uid()
    or dealer_id = auth.uid()
    or public.is_admin()
  );

drop policy if exists depreciation_insert_dealer on public.depreciation_requests;
create policy depreciation_insert_dealer on public.depreciation_requests
  for insert to authenticated
  with check (
    dealer_id = auth.uid()
    and status = 'pending'
    and public.is_approved_dealer(auth.uid())
    and public.is_selected_bid(bid_id)
    and seller_id = public.auction_seller(auction_id)
  );

-- 상태 변경은 respond_depreciation RPC(security definer)로만 가능
-- (update 정책을 만들지 않아 직접 UPDATE 는 차단됩니다)

-- 8-5. disputes -------------------------------------------------------------
drop policy if exists disputes_select on public.disputes;
create policy disputes_select on public.disputes
  for select to authenticated
  using (
    reporter_id = auth.uid()
    or target_id = auth.uid()
    or public.is_admin()
  );

drop policy if exists disputes_insert_self on public.disputes;
create policy disputes_insert_self on public.disputes
  for insert to authenticated
  with check (reporter_id = auth.uid());

drop policy if exists disputes_update_admin on public.disputes;
create policy disputes_update_admin on public.disputes
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- 9. 공개 피드 뷰 (개인정보·입찰 금액 제외, anon 열람 가능)
-- ---------------------------------------------------------------------------
create or replace view public.public_auction_feed as
select
  a.id,
  a.category,
  a.brand,
  a.model_name,
  a.reference,
  a.components,
  a.guide_price_krw,
  a.starts_at,
  a.ends_at,
  a.created_at,
  (select count(*) from public.bids b where b.auction_id = a.id)::int as bid_count
from public.auctions a
where a.is_public = true
  and a.status = 'live'
  and a.ends_at > now();

comment on view public.public_auction_feed is '홈 화면용 공개 경매 피드. 판매자·입찰 금액은 노출하지 않습니다.';

create or replace view public.public_archive_feed as
select
  a.id,
  a.category,
  a.brand,
  a.model_name,
  a.reference,
  coalesce(
    (select d.final_amount_krw
       from public.depreciation_requests d
      where d.auction_id = a.id and d.status = 'approved' and d.final_amount_krw is not null
      order by d.responded_at desc nulls last
      limit 1),
    b.amount_krw
  ) as final_price_krw,
  a.created_at,
  a.completed_at,
  round(extract(epoch from (a.completed_at - a.starts_at)) / 3600)::int as duration_hours
from public.auctions a
left join public.bids b on b.id = a.awarded_bid_id
where a.status = 'completed';

comment on view public.public_archive_feed is '낙찰 아카이브. 브랜드·모델·최종가·소요시간만 노출합니다.';

grant select on public.public_auction_feed to anon, authenticated;
grant select on public.public_archive_feed to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 10. Storage
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'auction-photos',
  'auction-photos',
  true,
  8388608,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'dealer-docs',
  'dealer-docs',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- 경매 사진: 공개 읽기, 본인 폴더만 쓰기
drop policy if exists boda_auction_photos_read on storage.objects;
create policy boda_auction_photos_read on storage.objects
  for select to public
  using (bucket_id = 'auction-photos');

drop policy if exists boda_auction_photos_insert on storage.objects;
create policy boda_auction_photos_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'auction-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists boda_auction_photos_update on storage.objects;
create policy boda_auction_photos_update on storage.objects
  for update to authenticated
  using (bucket_id = 'auction-photos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'auction-photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists boda_auction_photos_delete on storage.objects;
create policy boda_auction_photos_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'auction-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- 딜러 서류: 본인과 관리자만
drop policy if exists boda_dealer_docs_insert on storage.objects;
create policy boda_dealer_docs_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'dealer-docs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists boda_dealer_docs_select on storage.objects;
create policy boda_dealer_docs_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'dealer-docs'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

drop policy if exists boda_dealer_docs_delete on storage.objects;
create policy boda_dealer_docs_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'dealer-docs' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------------------------------------------------------------------------
-- 11. Realtime / 권한
-- ---------------------------------------------------------------------------
do $$
begin
  alter publication supabase_realtime add table public.auctions;
exception
  when duplicate_object then null;
  when undefined_object then null;
  when others then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.bids;
exception
  when duplicate_object then null;
  when undefined_object then null;
  when others then null;
end $$;

-- 앱 RPC 실행 권한
grant execute on function public.award_auction(uuid, uuid) to authenticated;
grant execute on function public.respond_depreciation(uuid, boolean, text) to authenticated;
grant execute on function public.admin_review_dealer(uuid, boolean, text) to authenticated;
grant execute on function public.set_dealer_ban(uuid, boolean, text) to authenticated;
grant execute on function public.admin_update_dispute(uuid, public.dispute_status, text) to authenticated;

-- 배치 함수는 서비스 롤 전용
revoke all on function public.expire_auctions() from public;
revoke all on function public.expire_auctions() from anon, authenticated;
grant execute on function public.expire_auctions() to service_role;

revoke all on function public.recalc_dealer_stats(uuid) from public;
revoke all on function public.recalc_dealer_stats(uuid) from anon, authenticated;
grant execute on function public.recalc_dealer_stats(uuid) to service_role;

-- ============================================================================
--  끝. 다음 단계: supabase/seed.sql (선택) → 앱 실행 → 관리자 role 지정
--  관리자 지정 예시:
--    update public.profiles set role = 'admin' where email = 'admin@boda.kr';
-- ============================================================================
