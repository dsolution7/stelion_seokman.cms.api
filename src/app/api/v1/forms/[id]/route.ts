import { NextRequest, NextResponse } from 'next/server';
import { handle, notFound, readJson } from '@/libs/forms/route';
import { parseBody, updateFormSchema } from '@/libs/forms/validation';
import { deleteForm, getForm, updateForm } from '@/libs/supabase/queries/forms.admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: Ctx) {
  return handle(request, async (ownerId) => {
    const { id } = await params;
    const form = await getForm(ownerId, id);
    if (!form) notFound();
    return NextResponse.json({ data: form });
  });
}

export async function PATCH(request: NextRequest, { params }: Ctx) {
  return handle(request, async (ownerId) => {
    const { id } = await params;
    const patch = parseBody(updateFormSchema, await readJson(request));
    const form = await updateForm(ownerId, id, patch);
    if (!form) notFound();
    return NextResponse.json({ data: form });
  });
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  return handle(request, async (ownerId) => {
    const { id } = await params;
    if (!(await deleteForm(ownerId, id))) notFound();
    return new NextResponse(null, { status: 204 });
  });
}
