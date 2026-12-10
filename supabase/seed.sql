-- ============================================================================
--  BODA 데모 시드 (선택)
--
--  사전 준비 — Supabase Dashboard → Authentication → Users 에서 아래 계정을 먼저 만드세요.
--    buyer@boda.demo      (일반 판매자)
--    dealer1@boda.demo    (청담 타임피스 · 승인 딜러)
--    dealer2@boda.demo    (압구정 워치하우스 · 승인 딜러)
--    dealer3@boda.demo    (종로 마스터골드 · 승인 딜러)
--    admin@boda.demo      (관리자)
--  비밀번호는 테스트용으로 동일하게 지정해도 됩니다. (예: boda1234!)
--  Email confirmation 이 켜져 있으면 확인 처리 후 실행하세요.
--
--  실행: SQL Editor → 이 파일 전체 실행
--  주의: buyer@boda.demo 의 기존 '시드 경매'는 재실행 시 삭제 후 다시 생성됩니다.
-- ============================================================================

do $$
declare
  v_buyer uuid;
  v_d1 uuid;
  v_d2 uuid;
  v_d3 uuid;
  v_admin uuid;
  v_a1 uuid;
  v_a2 uuid;
  v_a3 uuid;
  v_a4 uuid;
begin
  select id into v_buyer from auth.users where email = 'buyer@boda.demo';
  select id into v_d1 from auth.users where email = 'dealer1@boda.demo';
  select id into v_d2 from auth.users where email = 'dealer2@boda.demo';
  select id into v_d3 from auth.users where email = 'dealer3@boda.demo';
  select id into v_admin from auth.users where email = 'admin@boda.demo';

  if v_buyer is null or v_d1 is null or v_d2 is null or v_d3 is null or v_admin is null then
    raise notice '데모 계정이 모두 없어 시드를 건너뜁니다. Authentication → Users 에서 5개 계정을 먼저 만들어 주세요.';
    return;
  end if;

  -- 프로필 정리 (트리거가 만든 행을 갱신)
  perform set_config('boda.privileged', 'true', true);

  update public.profiles
  set role = 'user', display_name = '김서연', phone = '010-2481-7730'
  where id = v_buyer;

  update public.profiles
  set role = 'dealer',
      display_name = '청담 타임피스',
      business_name = '청담 타임피스',
      business_number = '211-88-40192',
      representative_name = '박정호',
      store_address = '서울 강남구 청담동 96-12 1층',
      sns_url = 'https://instagram.com/cheongdam_timepiece',
      shop_url = 'https://smartstore.naver.com/cheongdamtimepiece',
      dealer_status = 'approved',
      rating = 4.9,
      applied_at = now() - interval '210 days',
      approved_at = now() - interval '205 days'
  where id = v_d1;

  update public.profiles
  set role = 'dealer',
      display_name = '압구정 워치하우스',
      business_name = '압구정 워치하우스',
      business_number = '120-87-91204',
      representative_name = '이도현',
      store_address = '서울 강남구 압구정로 168 2층',
      dealer_status = 'approved',
      rating = 4.7,
      applied_at = now() - interval '180 days',
      approved_at = now() - interval '176 days'
  where id = v_d2;

  update public.profiles
  set role = 'dealer',
      display_name = '종로 마스터골드',
      business_name = '종로 마스터골드',
      business_number = '101-24-66310',
      representative_name = '최영식',
      store_address = '서울 종로구 종로3가 12-4',
      dealer_status = 'approved',
      rating = 4.5,
      applied_at = now() - interval '140 days',
      approved_at = now() - interval '136 days'
  where id = v_d3;

  update public.profiles
  set role = 'admin', display_name = '보다 운영팀'
  where id = v_admin;

  -- 기존 시드 경매 정리
  delete from public.auctions
  where seller_id = v_buyer
    and model_name in (
      '서브마리너 데이트 126610LN',
      '러브 브레이슬릿 17호',
      '순금 24K 골드바 10돈 (37.5g)',
      '데이저스트 36 플루티드 쥬빌리'
    );

  -- 1) 진행 중 · 시계
  insert into public.auctions (
    seller_id, category, brand, model_name, reference, produced_year,
    components, condition_note, defects, photos, ai_analysis,
    guide_price_krw, reserve_price_krw, starts_at, ends_at, status, is_public
  ) values (
    v_buyer, 'watch', '롤렉스', '서브마리너 데이트 126610LN',
    'Ref.126610LN · 41mm · 오이스터스틸 · 2024년 국내 정품', 2024,
    array['보증서', '정품 박스', '여분 링크'],
    '미착용급 민트 컨디션. 폴리싱 이력 없음.',
    array['생활 기스'],
    array[]::text[],
    jsonb_build_object(
      'category', 'watch', 'brand', '롤렉스', 'model', '서브마리너 데이트 126610LN',
      'reference', '126610LN', 'estimatedPriceKrw', 17500000,
      'condition', '미착용급 (민트)', 'confidence', 0.94, 'source', 'fallback'
    ),
    17500000, 16500000,
    now() - interval '24 hours', now() + interval '96 hours', 'live', true
  ) returning id into v_a1;

  -- 2) 진행 중 · 주얼리
  insert into public.auctions (
    seller_id, category, brand, model_name, reference, produced_year,
    components, condition_note, defects, photos, ai_analysis,
    guide_price_krw, starts_at, ends_at, status, is_public
  ) values (
    v_buyer, 'jewelry', '까르띠에', '러브 브레이슬릿 17호',
    '18K 옐로우골드 · 스크류 모티프 · 2023년 구매', 2023,
    array['보증서', '정품 박스'],
    '착용 5회 미만. 미세 잔기스만 있음.',
    array[]::text[],
    array[]::text[],
    jsonb_build_object(
      'category', 'jewelry', 'brand', '까르띠에', 'model', '러브 브레이슬릿',
      'reference', 'B6047417', 'estimatedPriceKrw', 6900000,
      'condition', '매우 양호', 'confidence', 0.91, 'source', 'fallback'
    ),
    6900000,
    now() - interval '8 hours', now() + interval '64 hours', 'live', true
  ) returning id into v_a2;

  -- 3) 진행 중 · 귀금속
  insert into public.auctions (
    seller_id, category, brand, model_name, reference,
    components, condition_note, defects, photos, ai_analysis,
    guide_price_krw, reserve_price_krw, starts_at, ends_at, status, is_public
  ) values (
    v_buyer, 'precious_metal', '한국금거래소', '순금 24K 골드바 10돈 (37.5g)',
    '999.9‰ · 미개봉 · 감정서 동봉',
    array['감정서'],
    '포장 미개봉. 실물 즉시 인계 가능.',
    array[]::text[],
    array[]::text[],
    jsonb_build_object(
      'category', 'precious_metal', 'brand', '한국금거래소', 'model', '순금 24K 골드바 37.5g',
      'reference', '10돈', 'estimatedPriceKrw', 5300000,
      'condition', '미개봉 (Mint)', 'confidence', 0.88, 'source', 'fallback'
    ),
    5300000, 5000000,
    now() - interval '44 hours', now() + interval '28 hours', 'live', true
  ) returning id into v_a3;

  -- 4) 낙찰 완료 · 감가 대기 (판매자 승인 테스트용)
  insert into public.auctions (
    seller_id, category, brand, model_name, reference, produced_year,
    components, condition_note, defects, photos, ai_analysis,
    guide_price_krw, starts_at, ends_at, status, is_public, awarded_at
  ) values (
    v_buyer, 'watch', '롤렉스', '데이저스트 36 플루티드 쥬빌리',
    'Ref.126234 · 36mm · 2024년', 2024,
    array['보증서', '정품 박스'],
    '생활 기스 외 찍힘 없음.',
    array['생활 기스'],
    array[]::text[],
    jsonb_build_object(
      'category', 'watch', 'brand', '롤렉스', 'model', '데이저스트 36 플루티드 쥬빌리',
      'reference', '126234', 'estimatedPriceKrw', 14200000,
      'condition', '양호', 'confidence', 0.9, 'source', 'fallback'
    ),
    14200000,
    now() - interval '5 days', now() + interval '2 hours', 'live', false, null
  ) returning id into v_a4;

  -- 입찰
  insert into public.bids (auction_id, dealer_id, amount_krw, memo, status, submitted_at)
  values (v_a1, v_d1, 17400000, '당일 출장 · 즉시 송금', 'submitted', now() - interval '18 hours')
  on conflict (auction_id, dealer_id) do update
    set amount_krw = excluded.amount_krw, memo = excluded.memo;

  insert into public.bids (auction_id, dealer_id, amount_krw, memo, status, submitted_at)
  values (v_a1, v_d2, 17150000, '검수 후 10분 내 입금', 'submitted', now() - interval '9 hours')
  on conflict (auction_id, dealer_id) do update
    set amount_krw = excluded.amount_krw, memo = excluded.memo;

  insert into public.bids (auction_id, dealer_id, amount_krw, memo, status, submitted_at)
  values (v_a3, v_d3, 5120000, '무감가 당일 매입 · 계좌 이체', 'submitted', now() - interval '20 hours')
  on conflict (auction_id, dealer_id) do update
    set amount_krw = excluded.amount_krw, memo = excluded.memo;

  insert into public.bids (auction_id, dealer_id, amount_krw, memo, status, submitted_at)
  values (v_a4, v_d1, 14000000, '현장 검수 후 정산', 'selected', now() - interval '2 days')
  on conflict (auction_id, dealer_id) do update
    set status = 'selected';

  -- 낙찰 확정 (경매 상태 + 입찰 상태)
  update public.auctions
  set status = 'awarded',
      awarded_bid_id = (select id from public.bids where auction_id = v_a4 and dealer_id = v_d1),
      awarded_at = now() - interval '6 hours'
  where id = v_a4;

  -- 감가 요청 (판매자 승인 대기)
  insert into public.depreciation_requests (
    auction_id, bid_id, seller_id, dealer_id,
    reason, amount_krw, original_amount_krw, status, requested_at
  )
  select
    v_a4,
    b.id,
    v_buyer,
    v_d1,
    '브레이슬릿 잠금부 내부 미세 마모 확인 (사진 첨부)',
    350000,
    14000000,
    'pending',
    now() - interval '3 hours'
  from public.bids b
  where b.auction_id = v_a4 and b.dealer_id = v_d1
    and not exists (
      select 1 from public.depreciation_requests d
      where d.auction_id = v_a4 and d.dealer_id = v_d1 and d.status = 'pending'
    );

  -- 분쟁 예시
  insert into public.disputes (
    auction_id, reporter_id, target_id, category, title, description, status
  )
  select
    v_a4,
    v_buyer,
    v_d2,
    'depreciation',
    '현장 방문 후 사유 불명 감가 요구',
    '낙찰 후 방문 검수에서 사진에 없던 하자를 주장하며 120만원 감가를 요구했습니다. 요청 사유가 구체적이지 않습니다.',
    'reviewing'
  where not exists (
    select 1 from public.disputes d
    where d.auction_id = v_a4 and d.title = '현장 방문 후 사유 불명 감가 요구'
  );

  -- 딜러 성과 재계산
  perform public.recalc_dealer_stats(v_d1);
  perform public.recalc_dealer_stats(v_d2);
  perform public.recalc_dealer_stats(v_d3);

  raise notice 'BODA 데모 시드 완료: 경매 4건, 입찰 4건, 감가 1건, 분쟁 1건';
end $$;

-- 관리자 계정 확인
-- select id, email, role from public.profiles where role = 'admin';
