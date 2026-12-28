import { NextRequest, NextResponse } from 'next/server';
import { refresh } from '@/libs/auth/session';
import { handle, readJson } from '@/libs/forms/route';
import { parseBody } from '@/libs/forms/validation';
import { refreshBodySchema } from '@/libs/auth/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  return handle(
    request,
    async () => {
      const { refresh_token } = parseBody(refreshBodySchema, await readJson(request));
      return NextResponse.json({ data: await refresh(refresh_token) });
    },
    { needsOwner: false },
  );
}
