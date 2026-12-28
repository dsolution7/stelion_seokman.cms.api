import { NextRequest, NextResponse } from 'next/server';
import { signIn } from '@/libs/auth/session';
import { handle, readJson } from '@/libs/forms/route';
import { parseBody } from '@/libs/forms/validation';
import { loginBodySchema } from '@/libs/auth/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  return handle(
    request,
    async () => {
      const { email, password } = parseBody(loginBodySchema, await readJson(request));
      return NextResponse.json({ data: await signIn(email, password) });
    },
    { needsOwner: false },
  );
}
