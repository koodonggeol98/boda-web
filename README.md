# 보다 · BODA

> 시계 · 주얼리 · 귀금속을 위한 **120시간 비공개 매입 경매** 플랫폼
> Next.js 14 (App Router) + TypeScript + Tailwind CSS + Supabase + Vercel

에르메스 오렌지 럭셔리 에디션 — `#E35D12` 오렌지, `#FAF6F0` 크림, `#231914` 에스프레소, `#B68B40` 골드 보더.
서체는 **Bodoni Moda**(영문 디스플레이) · **Pretendard**(한글 본문) · **JetBrains Mono**(숫자·코드).

---

## 1. 무엇이 들어 있나

| 영역 | 경로 | 설명 |
| --- | --- | --- |
| 소비자 앱 **보다** | `/` `/sell` `/my` `/my/[id]` | 헤이딜러식 4단계 AI 사진 인식 경매 등록, 진행 경매, 딜러 견적 비교·낙찰 선택, 감가 승인/거절 |
| 딜러 앱 **보다_파트너용** | `/partner` `/partner/hall` `/partner/hall/[id]` `/partner/bids` | 사업자 입점 신청, 실시간 경매장, AI 스펙·하자 리포트, 비공개 입찰, 낙찰·성사율 현황, 감가 요청 |
| 관리자 **BODA ADMIN** | `/admin` `/admin/dealers` `/admin/disputes` | 딜러 입점 심사(사업자등록증·매장사진·SNS), 성사율 모니터·영구 정지, 신고·분쟁 처리 |

핵심 규칙

- 경매는 **최대 120시간(5일)** — DB CHECK 제약 + 트리거로 강제
- 입찰은 **딜러당 1건, 비공개** — RLS 로 다른 딜러의 입찰 금액은 조회 불가, 판매자만 전체 열람
- **감가 승인제** — 낙찰 후 현장 검수 감가는 판매자가 승인해야 거래 확정 (거절 시 거래 결렬)
- **거래 성사율 30% 미만 → 영구 입찰 정지** — 낙찰 3건 이상인 딜러에 대해 DB 함수·트리거가 자동 처리, 관리자 수동 정지도 가능

---

## 2. 기술 스택

- **Next.js 14.2** App Router · React 18 · TypeScript 5 (strict)
- **Tailwind CSS 3.4** — `globals.css` 의 RGB 토큰 + `tailwind.config.ts` 매핑 (라이트/다크 자동)
- **Supabase** — Postgres 15, Auth(이메일), Storage, RLS, RPC
- **OpenAI Vision** (선택) — `gpt-4o-mini` 로 사진에서 브랜드·레퍼런스·시세 추출, 키가 없으면 구조화 폴백
- **Vercel** — 배포 + Cron(경매 만료 배치)

---

## 3. 폴더 구조

```
boda-web/
├─ next.config.mjs · tailwind.config.ts · postcss.config.mjs · tsconfig.json
├─ .env.example
├─ vercel.json                    # Cron: /api/cron/expire-auctions (매일 00:00 KST)
├─ supabase/
│  ├─ schema.sql                  # 테이블 · ENUM · 인덱스 · 트리거 · RPC · RLS · Storage 정책
│  └─ seed.sql                    # 데모 계정·경매·입찰 시드 (선택)
├─ public/demo/                   # 데모 모드 사진 3종
└─ src/
   ├─ middleware.ts               # 세션 쿠키 갱신 + 보호 경로 로그인 리다이렉트
   ├─ app/
   │  ├─ layout.tsx · globals.css · icon.svg · not-found.tsx · error.tsx
   │  ├─ (shop)/                  # 소비자 앱 (공통 헤더/푸터)
   │  │  ├─ page.tsx              # 홈: 히어로 · 내 경매 · 라이브 피드 · 4단계 · 안전장치 · 아카이브
   │  │  ├─ sell/page.tsx         # 4단계 등록 마법사
   │  │  ├─ my/page.tsx · my/[id]/page.tsx
   │  │  └─ login/page.tsx
   │  ├─ partner/                 # 딜러 앱 (에스프레소 헤더)
   │  │  ├─ page.tsx · login/page.tsx · apply/page.tsx
   │  │  ├─ hall/page.tsx · hall/[id]/page.tsx
   │  │  └─ bids/page.tsx
   │  ├─ admin/                   # 관리자 콘솔
   │  │  ├─ page.tsx · login/page.tsx
   │  │  ├─ dealers/page.tsx · disputes/page.tsx
   │  └─ api/
   │     ├─ analyze-watch/route.ts        # ★ AI 사진 인식 (OpenAI Vision + 폴백)
   │     ├─ auctions/route.ts             # 경매 등록
   │     ├─ auctions/[id]/bids/route.ts   # 비공개 입찰 (upsert)
   │     ├─ auctions/[id]/award/route.ts  # 낙찰자 선택 (RPC)
   │     ├─ auctions/[id]/depreciations/route.ts
   │     ├─ depreciations/[id]/route.ts   # 감가 승인/거절 (RPC)
   │     ├─ dealer/apply/route.ts         # 입점 신청
   │     ├─ disputes/route.ts             # 신고 접수
   │     ├─ admin/dealers/[id]/route.ts   # 승인·반려·정지·해제
   │     ├─ admin/disputes/[id]/route.ts
   │     ├─ cron/expire-auctions/route.ts
   │     └─ health/route.ts
   ├─ components/                 # UI 프리미티브 + 도메인 컴포넌트
   │  ├─ ui.tsx · BrandMark.tsx · SiteHeader.tsx · SiteFooter.tsx · DemoBanner.tsx
   │  ├─ AuctionCard.tsx · PhotoGallery.tsx · Countdown.tsx
   │  ├─ SellWizard.tsx · BidForm.tsx · AwardPanel.tsx
   │  ├─ DepreciationActions.tsx · DepreciationRequestForm.tsx · DisputeForm.tsx · DisputeActions.tsx
   │  ├─ DealerApplyForm.tsx · DealerAdminActions.tsx · AuthForm.tsx
   └─ lib/
      ├─ env.ts · types.ts · constants.ts · format.ts · cn.ts · api.ts
      ├─ auth.ts                  # requireUser / requireDealer / requirePartnerAccount / requireAdmin
      ├─ queries.ts               # 서버 데이터 계층 (DEMO 폴백 포함)
      ├─ demo.ts                  # DEMO 목업 데이터
      ├─ route-auth.ts            # 라우트 핸들러 인증·UUID 검증
      ├─ vision.ts                # OpenAI Vision 호출 + 구조화 폴백
      ├─ storage.ts · upload.ts   # Storage URL / 브라우저 업로드
      └─ supabase/{client,server,admin}.ts
```

---

## 4. 빠른 시작 (로컬)

```bash
# 1) 의존성
npm install

# 2) 환경변수
cp .env.example .env.local
#   → Supabase URL / ANON KEY 입력 (없으면 데모 모드로 실행됩니다)

# 3) 개발 서버
npm run dev
#   http://localhost:3000
```

### 데모 모드

`.env.local` 에 Supabase 키가 없으면 자동으로 **DEMO MODE** 로 뜹니다.

- 모든 화면(소비자·딜러·관리자)을 목업 데이터로 둘러볼 수 있습니다.
- 상단에 데모 배너가 표시되고, 쓰기 요청은 “저장되지 않음” 응답을 돌려줍니다.
- AI 분석은 OpenAI 키가 없어도 **구조화 폴백**(파일명·메모 단서 + 카테고리 가이드)으로 동작합니다.

> 데모 계정: 소비자 `김서연`, 딜러 `청담 타임피스`(성사율 84.2%), 관리자 `보다 운영팀`.
> Supabase 를 연결하면 실제 로그인·데이터로 전환됩니다.

---

## 5. Supabase 설정 순서

1. **프로젝트 생성** — https://supabase.com/dashboard → New project (리전: `Northeast Asia (Seoul)` 권장)
2. **스키마 실행** — SQL Editor 에서 `supabase/schema.sql` 전체 실행
   - 테이블 5개(`profiles`, `auctions`, `bids`, `depreciation_requests`, `disputes`)
   - ENUM 8개, 인덱스, 트리거, RPC 6개, RLS 정책, 공개 피드 뷰, Storage 버킷 2개(`auction-photos` 공개 / `dealer-docs` 비공개)
3. **Auth 설정** — Authentication → Providers → Email
   - 테스트 중에는 **Confirm email OFF** (켜 두면 가입 후 메일 인증 필요)
   - Site URL: `http://localhost:3000`, 배포 후에는 Vercel 도메인 추가
4. **키 복사** — Project Settings → API
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` → `.env.local`
   - `SUPABASE_SERVICE_ROLE_KEY` → 서버 전용 (크론)
5. **관리자 지정** — Auth 에서 관리자 계정을 만든 뒤
   ```sql
   update public.profiles set role = 'admin' where email = 'you@example.com';
   ```
6. **(선택) 시드** — `supabase/seed.sql` 상단 안내대로 5개 데모 계정을 만든 뒤 실행하면
   경매 4건·입찰 4건·감가 요청·분쟁 예시가 생성됩니다.

### 동작 확인

```bash
curl http://localhost:3000/api/health
# {"ok":true,"app":"boda-web","demo":false,"supabase":true,"serviceRole":true,"openai":false,...}
```

---

## 6. AI 사진 인식 (`/api/analyze-watch`)

- `POST multipart/form-data` — `image`(파일), `category`, `hint`
- `POST application/json` — `imageDataUrl`(data URL), `category`, `hint`

응답

```json
{
  "ok": true,
  "result": {
    "category": "watch",
    "brand": "롤렉스",
    "model": "서브마리너 데이트 126610LN",
    "reference": "126610LN",
    "estimatedPriceKrw": 17500000,
    "condition": "미착용급 (민트)",
    "checkpoints": ["다이얼 인덱스 정렬", "베젤 회전 클릭감", "브레이슬릿 스트레치"],
    "confidence": 0.94,
    "source": "openai"
  }
}
```

- `OPENAI_API_KEY` 가 있으면 `gpt-4o-mini` Vision 호출 (`response_format: json_object`, 25초 타임아웃)
- 키가 없거나 호출 실패 시 `source: "fallback"` + 신뢰도 0.2~0.42 로 폴백하고, UI 는 “간이 분석” 배지와 확인 안내를 띄웁니다.
- 업로드 사진은 **장당 8MB 이하 이미지**만 허용, 응답에 원본 이미지는 저장하지 않습니다.

---

## 7. Vercel 배포

```bash
git init && git add -A && git commit -m "feat: BODA Next.js + Supabase"
# GitHub 에 push 후 Vercel → Add New Project → Import
```

1. **Environment Variables** 에 `.env.local` 과 동일하게 입력
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (Production/Preview, 서버 전용)
   - `OPENAI_API_KEY`(선택), `OPENAI_VISION_MODEL`(선택)
   - `NEXT_PUBLIC_SITE_URL` = `https://your-app.vercel.app`
   - `CRON_SECRET` = 임의의 긴 문자열
2. **Deploy** → Build Command `npm run build`, Output `.next` (기본값)
3. **Supabase Auth URL 설정** — Authentication → URL Configuration
   - Site URL: Vercel 도메인
   - Redirect URLs: `https://your-app.vercel.app/**`
4. **Cron** — `vercel.json` 에 매일 00:00 KST(`0 15 * * *`)로 `/api/cron/expire-auctions` 등록됨
   - Hobby 플랜은 크론이 1일 1회로 제한됩니다. 실시간 만료가 필요하면 Supabase **pg_cron** 을 권장:
     ```sql
     select cron.schedule(
       'boda-expire-auctions',
       '*/10 * * * *',
       $$select public.expire_auctions();$$
     );
     ```
     (`pg_cron` 확장 활성화 후. 이 경우 Vercel Cron 은 없어도 됩니다.)

---

## 8. API 요약

| Method | Path | 권한 | 설명 |
| --- | --- | --- | --- |
| POST | `/api/analyze-watch` | 공개 | 사진 → 브랜드·모델·시세·체크포인트 |
| POST | `/api/auctions` | 로그인 | 경매 등록 (24/48/72/120시간) |
| POST | `/api/auctions/[id]/bids` | 승인 딜러 | 비공개 입찰 upsert |
| POST | `/api/auctions/[id]/award` | 판매자 | 낙찰자 선택 (`award_auction`) |
| POST | `/api/auctions/[id]/depreciations` | 낙찰 딜러 | 감가 요청 |
| PATCH | `/api/depreciations/[id]` | 판매자 | 감가 승인/거절 (`respond_depreciation`) |
| POST | `/api/dealer/apply` | 로그인 | 입점 신청 (role→dealer, status→pending) |
| POST | `/api/disputes` | 로그인 | 신고 접수 |
| PATCH | `/api/admin/dealers/[id]` | 관리자 | approve·reject·ban·unban |
| PATCH | `/api/admin/disputes/[id]` | 관리자 | 상태·처리 메모 |
| GET | `/api/cron/expire-auctions` | Cron secret | 만료 경매·입찰·감가 정리 |
| GET | `/api/health` | 공개 | 환경 점검 (비밀값 미노출) |

---

## 9. 데이터 모델

- **profiles** — `role(user/dealer/admin)`, 딜러 사업자정보·`dealer_status`·`rating`·`total_awards`·`completed_deals`·`success_rate`·`is_permanently_banned`·`banned_reason`
- **auctions** — `category(watch/jewelry/precious_metal)`, 브랜드·모델·레퍼런스, `components[]`, `defects[]`, `photos[]`, `ai_analysis jsonb`, `guide_price_krw`, `starts_at`/`ends_at`(≤120h), `status(live/awarded/completed/expired/canceled)`, `awarded_bid_id`
- **bids** — `(auction_id, dealer_id)` 유니크, `amount_krw`, `memo`, `status(submitted/selected/lost/withdrawn)`
- **depreciation_requests** — `reason`, `amount_krw`, `original_amount_krw`, `final_amount_krw`, `status(pending/approved/rejected/expired)`, `expires_at`(48h)
- **disputes** — `category`, `title`, `description`, `status(open/reviewing/resolved/dismissed)`, `admin_id`, `resolution_note`

### 성사율 · 자동 정지 로직

```
success_rate = (낙찰 후 거래 완료 건수) / (낙찰 건수) × 100
낙찰 3건 이상 AND success_rate < 30  →  is_permanently_banned = true, dealer_status = 'suspended'
```

- `bids.status` 가 `selected` 로 바뀌거나 경매가 `completed`/`canceled` 로 바뀔 때 `recalc_dealer_stats()` 트리거가 재계산합니다.
- 감가 요청을 **거절**하면 경매가 `canceled` 되어 “낙찰했지만 거래 미완료”로 집계 → 성사율 하락.
- 관리자 콘솔에서 수동 **영구 정지/해제**도 가능합니다.

---

## 10. 보안 (RLS)

| 테이블 | SELECT | INSERT | UPDATE |
| --- | --- | --- | --- |
| profiles | 본인 · 관리자 · 내 경매에 입찰한 딜러 | 본인(role=user) | 본인·관리자 (role·성사율·정지 필드는 트리거가 보호) |
| auctions | 판매자 · 관리자 · 승인 딜러(진행/낙찰/완료) | 본인 판매 | 판매자·관리자 (낙찰 필드는 트리거가 보호) |
| bids | **본인 입찰 · 내 경매 입찰 · 관리자** | 승인 딜러 본인 | 본인 입찰만 (상태는 `withdrawn` 외 변경 불가) |
| depreciation_requests | 판매자 · 해당 딜러 · 관리자 | 낙찰 딜러 본인 | 정책 없음 → RPC로만 |
| disputes | 신고자 · 대상 · 관리자 | 신고자 본인 | 관리자만 |

추가 장치

- `protect_profile_fields()` — 딜러가 스스로 승인 상태·성사율·영구정지를 바꾸지 못하게 (서비스 롤/RPC 예외)
- `protect_bid_fields()` — 딜러가 입찰 상태를 `selected` 로 조작하지 못하게
- `protect_auction_fields()` — 판매자가 `awarded_bid_id`·`completed_at` 을 임의 변경하지 못하게
- Storage: 경매 사진은 공개 버킷(읽기), 딜러 서류는 비공개 버킷(본인 + 관리자만)

---

## 11. 테스트 시나리오

1. **소비자** — `/sell` → 예시 사진 → AI 분석(폴백) → 브랜드/모델 확인 → 구성품·하자 선택 → 120시간 → 등록 → `/my` → 상세에서 견적 확인
2. **딜러** — `/partner/apply` 로 사업자 정보 제출 → 관리자 승인 → `/partner/hall` 에서 매물 열람 → 비공개 입찰 → `/partner/bids` 에서 성사율 확인
3. **낙찰·감가** — 판매자가 딜러 선택 → 딜러가 감가 요청 → 판매자 승인 시 `completed`, 거절 시 `canceled`
4. **자동 정지** — (SQL) 한 딜러에게 3건 낙찰 후 1건만 완료되도록 만들면 성사율 33.3% → 4건째에서 25%가 되어 자동 `is_permanently_banned = true`
   ```sql
   select id, business_name, total_awards, completed_deals, success_rate, is_permanently_banned
   from public.profiles where role = 'dealer';
   ```

---

## 12. 문제 해결

| 증상 | 원인 / 해결 |
| --- | --- |
| 로그인 후 계속 로그인 화면 | Supabase URL/KEY 오타, Auth Site URL 미설정, 이메일 미인증 |
| `permission denied for table ...` | `schema.sql` RLS 정책 미실행 또는 사용자 role 불일치 |
| 사진 업로드 403 | 로그인 세션 만료, Storage 버킷/정책 미생성 (`schema.sql` 재실행) |
| AI 분석이 항상 “간이 분석” | `OPENAI_API_KEY` 미설정 또는 호출 실패(쿼터·모델명). 서버 로그 확인 |
| 경매 등록 시 “최대 120시간” 오류 | `hours` 값이 120 초과이거나 `ends_at` 계산 오류 |
| 크론 401 | `CRON_SECRET` 값과 Vercel Cron 헤더 불일치 (또는 미설정 시 인증 생략) |
| 빌드 타입 오류 | `npm run typecheck` 로 확인. `@supabase/supabase-js` 버전 차이 시 `npm i` 재실행 |

---

## 13. 다음 단계 (로드맵)

- [ ] 카카오/네이버 소셜 로그인 (Supabase Auth Provider 추가)
- [ ] 실시간 입찰 알림 (Supabase Realtime 구독 + 푸시)
- [ ] 정산·에스크로 (토스페이먼츠/PortOne 연동)
- [ ] 딜러 앱 React Native 래핑 (`보다_파트너용`)
- [ ] 감정서 OCR · 가품 판별 모델 연동
- [ ] 관리자 감사 로그(audit_logs) 테이블

---

© BODA. 정식 오픈 준비 중인 시제품 코드베이스입니다. 운영 전 법무·정산·개인정보 처리방침 검토가 필요합니다.
