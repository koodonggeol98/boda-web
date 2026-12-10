import { DemoBanner } from '@/components/DemoBanner';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';
import { getViewer } from '@/lib/queries';

export default async function PartnerLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer('partner');

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader variant="partner" viewer={viewer} />
      <DemoBanner />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
