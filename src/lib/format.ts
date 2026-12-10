/** 숫자·금액·시간 표시 헬퍼 (서버/클라이언트 공용) */

export function num(value: unknown, fallback = 0): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

/** 1,740만원 / 3억 6,800만원 형태 */
export function formatKrw(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—';
  const n = Math.round(num(value));
  if (n <= 0) return '0원';
  if (n >= 100_000_000) {
    const eok = Math.floor(n / 100_000_000);
    const man = Math.round((n % 100_000_000) / 10_000);
    return man > 0 ? `${eok}억 ${man.toLocaleString('ko-KR')}만원` : `${eok}억원`;
  }
  const man = Math.round(n / 10_000);
  return `${man.toLocaleString('ko-KR')}만원`;
}

/** 만원 단위 입력 → 원 */
export function manToKrw(man: number): number {
  return Math.round(num(man) * 10_000);
}

/** 원 → 만원 (입력창 표시용) */
export function krwToMan(krw: number | null | undefined): number {
  if (krw === null || krw === undefined) return 0;
  return Math.round(num(krw) / 10_000);
}

export function formatRate(rate: number | null | undefined): string {
  if (rate === null || rate === undefined) return '—';
  const n = num(rate);
  return `${Number.isInteger(n) ? n : n.toFixed(1)}%`;
}

export function formatRating(rating: number | null | undefined): string {
  if (rating === null || rating === undefined) return '—';
  return num(rating).toFixed(1);
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  })
    .format(d)
    .replace(/\.$/, '');
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).format(d);
}

export function msLeft(endsAt: string, now: number = Date.now()): number {
  const end = new Date(endsAt).getTime();
  if (Number.isNaN(end)) return 0;
  return end - now;
}

/** '2일 7시간 남음' / '43분 남음' / '마감' */
export function remainingText(endsAt: string, now: number = Date.now()): string {
  const diff = msLeft(endsAt, now);
  if (diff <= 0) return '마감';
  const totalMinutes = Math.floor(diff / 60_000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days}일 ${hours}시간 남음`;
  if (hours > 0) return `${hours}시간 ${minutes}분 남음`;
  return `${Math.max(minutes, 1)}분 남음`;
}

export function remainingHours(endsAt: string, now: number = Date.now()): number {
  return Math.max(0, Math.ceil(msLeft(endsAt, now) / 3_600_000));
}

/** 경매 기간(시간) — 종료-시작 */
export function durationHours(startsAt: string, endsAt: string): number {
  const diff = new Date(endsAt).getTime() - new Date(startsAt).getTime();
  if (!Number.isFinite(diff) || diff <= 0) return 0;
  return Math.round(diff / 3_600_000);
}

export function percent(part: number, whole: number): number {
  if (!whole || whole <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((part / whole) * 100)));
}

/** 010-0000-0000 마스킹 (판매자 개인정보 보호) */
export function maskPhone(phone: string | null | undefined): string {
  if (!phone) return '';
  const digits = phone.replace(/[^0-9]/g, '');
  if (digits.length < 7) return phone;
  return `${digits.slice(0, 3)}-****-${digits.slice(-4)}`;
}

/** 안전한 파일 확장자 */
export function fileExtension(name: string): string {
  const match = /\.([a-zA-Z0-9]{2,5})$/.exec(name);
  return match ? match[1].toLowerCase() : 'jpg';
}
