import { NextRequest, NextResponse } from 'next/server';
import { ApiError } from '@/libs/forms/errors';
import { handle, notFound, readJson } from '@/libs/forms/route';
import { assertSlug, buildAnswers, parseBody, submitBodySchema } from '@/libs/forms/validation';
import { submitFormResponse } from '@/libs/supabase/queries/forms.admin';
import { getPublishedFormBySlug } from '@/libs/supabase/queries/forms.server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  return handle(
    request,
    async () => {
      const { slug } = await params;
      assertSlug(slug);
      const body = parseBody(submitBodySchema, await readJson(request));

      const form = await getPublishedFormBySlug(slug);
      if (!form) notFound();
      if (!form.is_open) throw new ApiError(409, '마감된 폼입니다.', 'FORM_CLOSED');

      const answers = buildAnswers(form.fields, body.answers);
      const userAgent = request.headers.get('user-agent');
      const id = await submitFormResponse(slug, answers, userAgent);
      return NextResponse.json(
        { data: { id, success_message: form.success_message } },
        { status: 201 },
      );
    },
    { needsOwner: false },
  );
}
