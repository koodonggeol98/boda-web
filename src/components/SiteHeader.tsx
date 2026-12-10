'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { BrandMark } from '@/components/BrandMark';
import { cn } from '@/lib/cn';
import { NAV } from '@/lib/constants';
import { hasSupabase } from '@/lib/env';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import type { Profile } from '@/lib/types';

type Variant = 'shop' | 'partner' | 'admin';

interface SiteHeaderProps {
  variant?: Variant;
  viewer?: Profile | null;
}

const HOME: Record<Variant, string> = {
  shop: '/',
  partner: '/partner/hall',
  admin: '/admin'
};

const LOGIN: Record<Variant, string> = {
  shop: '/login',
  partner: '/partner/login',
  admin: '/admin/login'
};

const SUB: Record<Variant, string> = {
  shop: 'MAISON BODA',
  partner: 'PARTNER',
  admin: 'ADMIN'
};

export function SiteHeader({ variant = 'shop', viewer = null }: SiteHeaderProps) {
  const pathname = usePathname() ?? '/';
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const isDark = variant !== 'shop';
  const items = NAV[variant];

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    if (href === '/admin') return pathname === '/admin';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  async function signOut() {
    if (!hasSupabase) {
      router.push(LOGIN[variant]);
      return;
    }
    setBusy(true);
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
      router.replace(LOGIN[variant]);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <header
      className={cn(
        'sticky top-0 z-40 border-b backdrop-blur-xl',
        isDark
          ? 'border-gold/25 bg-[#1B120E]/92 text-[#FFF9F2]'
          : 'border-gold/25 bg-cream/88 text-ink'
      )}
    >
      <div className="shell flex h-16 items-center justify-between gap-3">
        <Link href={HOME[variant]} className="shrink-0" aria-label="BODA 홈">
          <BrandMark tone={isDark ? 'light' : 'dark'} sub={SUB[variant]} />
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'rounded-full px-3.5 py-2 text-[12.5px] font-bold transition',
                isActive(item.href)
                  ? isDark
                    ? 'bg-white/10 text-[#FFF9F2]'
                    : 'bg-orange/10 text-orange'
                  : isDark
                    ? 'text-[#C9B7A6] hover:text-[#FFF9F2]'
                    : 'text-ink-2 hover:text-ink'
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {viewer ? (
            <>
              <span
                className={cn(
                  'hidden max-w-[130px] truncate text-[12px] font-semibold sm:block',
                  isDark ? 'text-[#C9B7A6]' : 'text-ink-2'
                )}
              >
                {viewer.business_name ?? viewer.display_name}
              </span>
              <button
                type="button"
                onClick={signOut}
                disabled={busy}
                className={cn(
                  'rounded-lg px-2.5 py-1.5 text-[11.5px] font-bold transition disabled:opacity-50',
                  isDark ? 'text-[#C9B7A6] hover:bg-white/10' : 'text-ink-2 hover:bg-surface-2'
                )}
              >
                로그아웃
              </button>
            </>
          ) : hasSupabase ? (
            <Link
              href={LOGIN[variant]}
              className={cn(
                'rounded-lg px-3 py-1.5 text-[12px] font-bold transition',
                isDark
                  ? 'border border-gold/40 text-[#FFF9F2] hover:bg-white/10'
                  : 'border border-gold/45 text-ink hover:bg-surface-2'
              )}
            >
              로그인
            </Link>
          ) : (
            <span className="badge badge-muted">데모</span>
          )}

          {variant === 'shop' ? (
            <Link href="/sell" className="btn btn-primary btn-sm hidden sm:inline-flex">
              경매 등록
            </Link>
          ) : null}
        </div>
      </div>

      <div className="shell flex gap-1 overflow-x-auto pb-2 no-scrollbar md:hidden">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'shrink-0 rounded-full px-3 py-1.5 text-[11.5px] font-bold',
              isActive(item.href)
                ? 'bg-orange text-white'
                : isDark
                  ? 'bg-white/5 text-[#C9B7A6]'
                  : 'bg-surface-2 text-ink-2'
            )}
          >
            {item.label}
          </Link>
        ))}
      </div>
    </header>
  );
}
