'use client';

import { STORAGE_BUCKET_AUCTIONS, STORAGE_BUCKET_DEALER_DOCS } from '@/lib/constants';
import { hasSupabase } from '@/lib/env';
import { fileExtension } from '@/lib/format';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';

/**
 * 브라우저에서 Supabase Storage 로 직접 업로드.
 * (서버 라우트의 바디 사이즈 제한을 피하고, RLS 폴더 정책으로 본인 폴더에만 씁니다)
 * DEMO 모드에서는 업로드하지 않고 빈 배열을 반환합니다.
 */

async function uploadAll(bucket: string, files: File[], userId: string): Promise<string[]> {
  if (!hasSupabase || files.length === 0) return [];
  const supabase = createSupabaseBrowserClient();
  const paths: string[] = [];

  for (const file of files) {
    const path = `${userId}/${crypto.randomUUID()}.${fileExtension(file.name)}`;
    const { error } = await supabase.storage.from(bucket).upload(path, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type || 'image/jpeg'
    });
    if (error) {
      throw new Error(`파일 업로드에 실패했습니다: ${error.message}`);
    }
    paths.push(path);
  }
  return paths;
}

export function uploadAuctionPhotos(files: File[], userId: string): Promise<string[]> {
  return uploadAll(STORAGE_BUCKET_AUCTIONS, files, userId);
}

export function uploadDealerDocs(files: File[], userId: string): Promise<string[]> {
  return uploadAll(STORAGE_BUCKET_DEALER_DOCS, files, userId);
}
