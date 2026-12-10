import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-full bg-orange font-display text-[24px] font-bold text-white ring-1 ring-gold/70">
        B
      </div>
      <div className="mt-5 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-orange">404 · not found</div>
      <h1 className="mt-2 text-[24px] font-extrabold tracking-tight text-ink">페이지를 찾을 수 없습니다</h1>
      <p className="mt-2 max-w-sm text-[12.5px] leading-relaxed text-ink-2">
        주소가 바뀌었거나, 접근 권한이 없는 경매일 수 있습니다. 내 경매와 경매장에서 다시 확인해 주세요.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link href="/" className="btn btn-primary btn-sm">보다 홈</Link>
        <Link href="/my" className="btn btn-outline btn-sm">내 경매</Link>
        <Link href="/partner/hall" className="btn btn-outline btn-sm">경매장</Link>
      </div>
    </div>
  );
}
