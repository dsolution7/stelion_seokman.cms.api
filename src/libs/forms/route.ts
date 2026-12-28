import { NextRequest, NextResponse } from 'next/server';
import { validateApiKey } from '@/libs/openapi/auth';
import { ApiError } from '@/libs/forms/errors';
import { getOwnerId } from '@/libs/forms/owner';

const MAX_BODY_BYTES = 200_000;

/**
 * 폼 API 공통 처리: X-API-Key 검증 → (필요 시) 소유자 확인 → 에러를 JSON 응답으로 변환.
 * 예상 못한 예외는 로그만 남기고 일반화된 500으로 응답한다.
 */
export async function handle(
  request: NextRequest,
  fn: (ownerId: string) => Promise<NextResponse>,
  opts: { needsOwner?: boolean } = {},
): Promise<NextResponse> {
  const authError = validateApiKey(request);
  if (authError) return authError;

  try {
    const ownerId = opts.needsOwner === false ? '' : getOwnerId();
    return await fn(ownerId);
  } catch (err) {
    if (err instanceof ApiError) {
      return NextResponse.json(
        err.code ? { error: err.message, code: err.code } : { error: err.message },
        { status: err.status },
      );
    }
    console.error('[Forms API]', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function readJson(request: NextRequest): Promise<unknown> {
  const length = Number(request.headers.get('content-length') ?? 0);
  if (length > MAX_BODY_BYTES) throw new ApiError(413, '요청 본문이 너무 큽니다.');
  const text = await request.text();
  if (Buffer.byteLength(text) > MAX_BODY_BYTES) throw new ApiError(413, '요청 본문이 너무 큽니다.');
  try {
    return JSON.parse(text);
  } catch {
    throw new ApiError(400, '올바른 JSON이 아닙니다.', 'INVALID_BODY');
  }
}

export function notFound(): never {
  throw new ApiError(404, 'Not Found');
}

/** page(>=1), limit(1~50, 기본 10) — 기존 /api/v1/[resource] 규칙과 동일 */
export function parsePaging(request: NextRequest): { page: number; limit: number } {
  const sp = request.nextUrl.searchParams;
  const page = Math.max(1, parseInt(sp.get('page') ?? '1', 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(sp.get('limit') ?? '10', 10) || 10));
  return { page, limit };
}
