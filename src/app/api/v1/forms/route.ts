import { NextRequest, NextResponse } from 'next/server';
import { handle, parsePaging, readJson } from '@/libs/forms/route';
import { createFormSchema, parseBody } from '@/libs/forms/validation';
import { createForm, listForms } from '@/libs/supabase/queries/forms.admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return handle(request, async (ownerId) => {
    const { page, limit } = parsePaging(request);
    const { forms, total } = await listForms(ownerId, page, limit);
    return NextResponse.json({ data: forms, total, page, limit });
  });
}

export async function POST(request: NextRequest) {
  return handle(request, async (ownerId) => {
    const input = parseBody(createFormSchema, await readJson(request));
    const form = await createForm(ownerId, input);
    return NextResponse.json({ data: form }, { status: 201 });
  });
}
