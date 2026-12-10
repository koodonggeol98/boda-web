import { NextResponse } from 'next/server';
import { jsonError, jsonOk } from '@/lib/api';
import { CATEGORIES, MAX_PHOTO_BYTES } from '@/lib/constants';
import { analyzeWatchImage } from '@/lib/vision';
import type { AuctionCategory } from '@/lib/types';

export const runtime = 'nodejs';
export const maxDuration = 60;

const MAX_IMAGE_BYTES = MAX_PHOTO_BYTES;
const MAX_DATA_URL_LENGTH = 12 * 1024 * 1024; // base64 포함 약 9MB

function parseCategory(value: unknown): AuctionCategory | undefined {
  return typeof value === 'string' && (CATEGORIES as string[]).includes(value)
    ? (value as AuctionCategory)
    : undefined;
}

/**
 * POST /api/analyze-watch
 * - multipart/form-data: image(File), category, hint
 * - application/json: imageDataUrl, category, hint
 * OpenAI Vision 키가 있으면 실제 인식, 없으면 구조화 폴백을 반환합니다.
 */
export async function POST(request: Request) {
  try {
    const contentType = request.headers.get('content-type') ?? '';
    let imageDataUrl: string | null = null;
    let fileName = '';
    let category: AuctionCategory | undefined;
    let hint = '';

    if (contentType.includes('multipart/form-data')) {
      const form = await request.formData();
      const file = form.get('image');
      const categoryValue = form.get('category');
      const hintValue = form.get('hint');

      category = parseCategory(categoryValue);
      if (typeof hintValue === 'string') hint = hintValue.slice(0, 200);

      if (file && typeof file === 'object' && 'arrayBuffer' in file) {
        const blob = file as File;
        if (!blob.type.startsWith('image/')) {
          return jsonError('이미지 파일만 업로드할 수 있습니다.', 415);
        }
        if (blob.size > MAX_IMAGE_BYTES) {
          return jsonError('사진은 장당 8MB 이하만 가능합니다.', 413);
        }
        const buffer = Buffer.from(await blob.arrayBuffer());
        imageDataUrl = `data:${blob.type || 'image/jpeg'};base64,${buffer.toString('base64')}`;
        fileName = blob.name ?? '';
      }
    } else {
      const body = (await request.json().catch(() => null)) as
        | { imageDataUrl?: unknown; category?: unknown; hint?: unknown; fileName?: unknown }
        | null;

      if (!body) {
        return jsonError('요청 본문을 읽을 수 없습니다.', 400);
      }

      category = parseCategory(body.category);
      if (typeof body.hint === 'string') hint = body.hint.slice(0, 200);
      if (typeof body.fileName === 'string') fileName = body.fileName.slice(0, 200);

      if (typeof body.imageDataUrl === 'string') {
        if (!body.imageDataUrl.startsWith('data:image/')) {
          return jsonError('imageDataUrl 은 data:image/... 형식이어야 합니다.', 415);
        }
        if (body.imageDataUrl.length > MAX_DATA_URL_LENGTH) {
          return jsonError('이미지 용량이 너무 큽니다.', 413);
        }
        imageDataUrl = body.imageDataUrl;
      }
    }

    if (!imageDataUrl && !category) {
      return jsonError('사진 또는 카테고리를 지정해 주세요.', 400);
    }

    const result = await analyzeWatchImage({ imageDataUrl, category, hint, fileName });
    return jsonOk({ result });
  } catch (error) {
    console.error('[boda:analyze-watch]', error);
    return jsonError('사진 분석 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.', 500);
  }
}

export function GET() {
  return NextResponse.json(
    { ok: false, error: 'POST 로 이미지를 보내 주세요.' },
    { status: 405, headers: { Allow: 'POST' } }
  );
}
