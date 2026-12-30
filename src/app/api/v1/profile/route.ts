import { NextRequest, NextResponse } from 'next/server';
import { updateProfileBodySchema } from '@/libs/auth/validation';
import { handle, readJson } from '@/libs/forms/route';
import { parseBody } from '@/libs/forms/validation';
import { getMyProfile, updateMyName } from '@/libs/supabase/queries/profile.me';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return handle(request, async (ownerId) => NextResponse.json({ data: await getMyProfile(ownerId) }));
}

export async function PATCH(request: NextRequest) {
  return handle(request, async (ownerId) => {
    const { full_name } = parseBody(updateProfileBodySchema, await readJson(request));
    return NextResponse.json({ data: await updateMyName(ownerId, full_name) });
  });
}
