import { isDemoMode } from '@/lib/env';

export function DemoBanner() {
  if (!isDemoMode) return null;

  return (
    <div className="border-b border-warn/25 bg-warn/10">
      <div className="shell flex flex-wrap items-center justify-between gap-2 py-2 text-[11.5px] font-semibold text-warn">
        <span>데모 데이터로 표시 중입니다. 실제 저장·결제는 Supabase 연결 후 동작합니다.</span>
        <span className="font-mono text-[10.5px] uppercase tracking-wider">demo mode</span>
      </div>
    </div>
  );
}
