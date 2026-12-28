import { NextRequest, NextResponse } from 'next/server';
import { handle, notFound, readJson } from '@/libs/forms/route';
import { parseBody, updateResponseSchema } from '@/libs/forms/validation';
import { getResponse, updateResponse } from '@/libs/supabase/queries/forms.admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string; responseId: string }> };

export async function GET(request: NextRequest, { params }: Ctx) {
  return handle(request, async (ownerId) => {
    const { id, responseId } = await params;
    const response = await getResponse(ownerId, id, responseId);
    if (!response) notFound();
    return NextResponse.json({ data: response });
  });
}

export async function PATCH(request: NextRequest, { params }: Ctx) {
  return handle(request, async (ownerId) => {
    const { id, responseId } = await params;
    const patch = parseBody(updateResponseSchema, await readJson(request));
    const response = await updateResponse(ownerId, id, responseId, patch);
    if (!response) notFound();
    return NextResponse.json({ data: response });
  });
}
