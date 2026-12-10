/**
 * 환경변수 단일 진입점.
 * NEXT_PUBLIC_* 값은 빌드 시점에 정적으로 인라인되므로 반드시 리터럴로 참조합니다.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
export const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';

export const OPENAI_API_KEY = process.env.OPENAI_API_KEY ?? '';
export const OPENAI_VISION_MODEL = process.env.OPENAI_VISION_MODEL || 'gpt-4o-mini';

const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? '';
export const SITE_URL = configuredSiteUrl.startsWith('http') ? configuredSiteUrl : 'http://localhost:3000';
export const CRON_SECRET = process.env.CRON_SECRET ?? '';

/** Supabase 프로젝트가 연결되었는지 */
export const hasSupabase =
  SUPABASE_URL.startsWith('http') && SUPABASE_ANON_KEY.split('.').length === 3;

/** 서버 전용(서비스 롤) 키까지 준비되었는지 */
export const hasServiceRole = hasSupabase && SUPABASE_SERVICE_ROLE_KEY.split('.').length === 3;

/**
 * DEMO 모드: Supabase 환경변수가 없을 때.
 * 화면·흐름 검수용 목업 데이터로 동작하며 쓰기 요청은 저장되지 않습니다.
 */
export const isDemoMode = !hasSupabase;

export const DEMO_NOTICE =
  '데모 모드입니다. .env.local 에 Supabase 키를 넣으면 실제 데이터로 동작합니다.';

export const APP_NAME = '보다';
export const APP_NAME_EN = 'BODA';
export const APP_TAGLINE = 'MAISON BODA · PRIVATE AUCTION';
