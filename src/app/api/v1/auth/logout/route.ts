import { NextRequest, NextResponse } from 'next/server';
import { getBearer, signOut } from '@/libs/auth/session';
import { handle } from '@/libs/forms/route';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  return handle(
    request,
    async () => {
      const token = getBearer(request);
      // 이미 만료된 토큰이어도 프론트는 쿠키를 지우면 되므로 실패를 드러내지 않는다
      if (token) await signOut(token).catch((err) => console.warn('[Auth] signOut failed', err));
      return new NextResponse(null, { status: 204 });
    },
    { needsOwner: false },
  );
}
