import { NextRequest, NextResponse } from 'next/server';
import { handle, notFound } from '@/libs/forms/route';
import { assertSlug } from '@/libs/forms/validation';
import { getPublishedFormBySlug } from '@/libs/supabase/queries/forms.server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  return handle(
    request,
    async () => {
      const { slug } = await params;
      assertSlug(slug);
      const form = await getPublishedFormBySlug(slug);
      if (!form) notFound();
      return NextResponse.json({ data: form });
    },
    { needsOwner: false },
  );
}
