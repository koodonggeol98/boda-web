import { STORAGE_BUCKET_AUCTIONS } from '@/lib/constants';
import { SUPABASE_URL } from '@/lib/env';

/**
 * 사진 경로 → 표시 URL.
 * - 데모/로컬 경로(/demo/...)와 외부 URL, data URL 은 그대로 반환
 * - Supabase Storage 경로는 public URL 로 변환
 */
export function auctionPhotoUrl(path: string | null | undefined): string {
  if (!path) return '';
  if (
    path.startsWith('http://') ||
    path.startsWith('https://') ||
    path.startsWith('data:') ||
    path.startsWith('/')
  ) {
    return path;
  }
  if (!SUPABASE_URL) return path;
  return `${SUPABASE_URL}/storage/v1/object/public/${STORAGE_BUCKET_AUCTIONS}/${path}`;
}

export function firstPhoto(photos: string[] | null | undefined): string {
  if (!photos || photos.length === 0) return '';
  return auctionPhotoUrl(photos[0]);
}
