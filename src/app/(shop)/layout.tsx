import { DemoBanner } from '@/components/DemoBanner';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';
import { getViewer } from '@/lib/queries';

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer('shop');

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader variant="shop" viewer={viewer} />
      <DemoBanner />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
