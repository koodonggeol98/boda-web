import { NextResponse } from 'next/server';

/** 공통 성공 응답 */
export function jsonOk(payload: Record<string, unknown> = {}, status = 200) {
  return NextResponse.json({ ok: true, ...payload }, { status });
}

/** 공통 오류 응답 */
export function jsonError(message: string, status = 400, extra: Record<string, unknown> = {}) {
  return NextResponse.json({ ok: false, error: message, ...extra }, { status });
}

/** 데모 모드 쓰기 요청 응답 — 저장 없이 UI 흐름만 확인 */
export function demoResponse(payload: Record<string, unknown> = {}) {
  return NextResponse.json(
    {
      ok: true,
      demo: true,
      notice: '데모 모드에서는 실제로 저장되지 않습니다.',
      ...payload
    },
    { status: 200 }
  );
}

export async function readJson<T>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function toNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const cleaned = value.replace(/[^0-9.-]/g, '');
    if (!cleaned) return null;
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Supabase 오류 메시지를 사용자 문구로 변환 */
export function supabaseErrorMessage(error: unknown, fallback: string): string {
  const message =
    typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message: unknown }).message)
      : '';
  if (!message) return fallback;
  // RLS 위반은 원문이 그대로 노출되므로 안내 문구로 치환
  if (message.includes('row-level security') || message.includes('permission denied')) {
    return '권한이 없습니다. 로그인 상태와 계정 권한을 확인해 주세요.';
  }
  return message;
}
