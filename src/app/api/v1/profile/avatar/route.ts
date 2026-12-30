import { NextRequest, NextResponse } from 'next/server';
import { avatarBodySchema } from '@/libs/auth/validation';
import { handle, readJson } from '@/libs/forms/route';
import { parseBody } from '@/libs/forms/validation';
import { removeMyAvatar, setMyAvatar } from '@/libs/supabase/queries/profile.me';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PUT(request: NextRequest) {
  return handle(request, async (ownerId) => {
    const { image } = parseBody(avatarBodySchema, await readJson(request));
    return NextResponse.json({ data: await setMyAvatar(ownerId, image) });
  });
}

export async function DELETE(request: NextRequest) {
  return handle(request, async (ownerId) => NextResponse.json({ data: await removeMyAvatar(ownerId) }));
}
