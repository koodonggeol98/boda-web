import { DemoBanner } from '@/components/DemoBanner';
import { SiteHeader } from '@/components/SiteHeader';
import { getViewer } from '@/lib/queries';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer('admin');

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader variant="admin" viewer={viewer} />
      <DemoBanner />
      <main className="flex-1 bg-cream">{children}</main>
      <footer className="border-t border-gold/20 bg-surface px-4 py-4 text-center text-[10.5px] text-ink-3">
        BODA 운영 콘솔 · 관리자 전용 · 모든 제재 이력은 감사 로그로 남습니다
      </footer>
    </div>
  );
}
