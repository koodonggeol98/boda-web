import type { Metadata, Viewport } from 'next';
import { Bodoni_Moda, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const bodoni = Bodoni_Moda({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-bodoni',
  display: 'swap',
  adjustFontFallback: false
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-mono',
  display: 'swap',
  adjustFontFallback: false
});

const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? '';
const siteUrl = configuredSiteUrl.startsWith('http') ? configuredSiteUrl : 'https://boda-web-alpha.vercel.app';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: '보다 BODA — 시계·주얼리·귀금속 매입 경매',
    template: '%s · 보다 BODA'
  },
  description:
    '찍는 순간 시세가 열립니다. AI 사진 인식과 인증 딜러의 120시간 비공개 매입 경매, 감가 승인제로 안전하게.',
  applicationName: 'BODA',
  keywords: ['명품 매입', '시계 경매', '주얼리 매입', '귀금속', '보다', 'BODA', '비공개 입찰'],
  openGraph: {
    type: 'website',
    locale: 'ko_KR',
    siteName: '보다 BODA',
    title: '보다 BODA — 명품 매입 경매',
    description: 'AI 사진 인식 · 인증 딜러 비공개 입찰 · 최대 120시간 · 감가 승인제'
  },
  robots: { index: true, follow: true }
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FAF6F0' },
    { media: '(prefers-color-scheme: dark)', color: '#120E0C' }
  ]
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={`${bodoni.variable} ${jetbrains.variable}`}>
      <body className="min-h-dvh bg-cream text-ink">{children}</body>
    </html>
  );
}
