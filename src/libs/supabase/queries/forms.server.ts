import { createClient } from '@/libs/supabase/server';
import { ApiError } from '@/libs/forms/errors';
import type { PublicForm } from '@/types/form';

const PUBLIC_COLUMNS = 'id, slug, title, description, fields, max_responses, close_at, success_message';

/** 게시된 폼만 조회한다 (anon + RLS: stelion_forms_public_read_published) */
export async function getPublishedFormBySlug(slug: string): Promise<PublicForm | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('stelion_forms')
    .select(PUBLIC_COLUMNS)
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();
  if (error) {
    console.error('[getPublishedFormBySlug]', error);
    throw new ApiError(500, '폼을 불러오지 못했습니다.');
  }
  if (!data) return null;
  const isOpen = !data.close_at || new Date(data.close_at).getTime() > Date.now();
  return { ...(data as Omit<PublicForm, 'is_open'>), is_open: isOpen };
}
