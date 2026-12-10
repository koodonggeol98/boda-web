import { jsonOk } from '@/lib/api';
import { hasServiceRole, hasSupabase, isDemoMode } from '@/lib/env';

export const dynamic = 'force-dynamic';

/** GET /api/health — 배포 환경 점검 (비밀값은 노출하지 않음) */
export function GET() {
  return jsonOk({
    app: 'boda-web',
    demo: isDemoMode,
    supabase: hasSupabase,
    serviceRole: hasServiceRole,
    openai: Boolean(process.env.OPENAI_API_KEY),
    time: new Date().toISOString()
  });
}
