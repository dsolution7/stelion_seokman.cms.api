import { NextRequest, NextResponse } from 'next/server';
import { ApiError } from '@/libs/forms/errors';
import { handle, notFound, parsePaging } from '@/libs/forms/route';
import { listResponses } from '@/libs/supabase/queries/forms.admin';
import { RESPONSE_STATUSES, type ResponseStatus } from '@/types/form';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return handle(request, async (ownerId) => {
    const { id } = await params;
    const { page, limit } = parsePaging(request);
    const status = request.nextUrl.searchParams.get('status');
    if (status && !(RESPONSE_STATUSES as readonly string[]).includes(status)) {
      throw new ApiError(400, '유효하지 않은 status입니다.', 'INVALID_QUERY');
    }
    const result = await listResponses(ownerId, id, {
      page,
      limit,
      status: (status as ResponseStatus | null) ?? undefined,
    });
    if (!result) notFound();
    return NextResponse.json({ data: result.responses, total: result.total, page, limit });
  });
}
