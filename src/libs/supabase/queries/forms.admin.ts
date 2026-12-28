import { createAdminClient } from '@/libs/supabase/admin';
import { ApiError } from '@/libs/forms/errors';
import { assertUuid, type CreateFormInput, type UpdateFormInput, type UpdateResponseInput } from '@/libs/forms/validation';
import type { Form, FormAnswer, FormResponse, ResponseStatus } from '@/types/form';

// owner_id는 응답에 싣지 않는다
const FORM_COLUMNS =
  'id, slug, title, description, fields, status, max_responses, close_at, success_message, created_at, updated_at';
const RESPONSE_COLUMNS = 'id, form_id, answers, status, admin_memo, user_agent, created_at, updated_at';

function fail(scope: string, error: unknown, message: string): never {
  console.error(`[${scope}]`, error);
  throw new ApiError(500, message);
}

function isUniqueViolation(error: { code?: string }): boolean {
  return error.code === '23505';
}

export async function listForms(
  ownerId: string,
  page: number,
  limit: number,
): Promise<{ forms: Form[]; total: number }> {
  const supabase = createAdminClient();
  const from = (page - 1) * limit;
  const { data, error, count } = await supabase
    .from('stelion_forms')
    .select(FORM_COLUMNS, { count: 'exact' })
    .eq('owner_id', ownerId)
    .order('created_at', { ascending: false })
    .range(from, from + limit - 1);
  if (error) fail('listForms', error, '폼 목록을 불러오지 못했습니다.');
  return { forms: (data ?? []) as Form[], total: count ?? 0 };
}

export async function getForm(ownerId: string, id: string): Promise<Form | null> {
  assertUuid(id, '폼 ID');
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('stelion_forms')
    .select(FORM_COLUMNS)
    .eq('id', id)
    .eq('owner_id', ownerId)
    .maybeSingle();
  if (error) fail('getForm', error, '폼을 불러오지 못했습니다.');
  return (data as Form | null) ?? null;
}

export async function createForm(ownerId: string, input: CreateFormInput): Promise<Form> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('stelion_forms')
    .insert({ ...input, owner_id: ownerId })
    .select(FORM_COLUMNS)
    .single();
  if (error) {
    if (isUniqueViolation(error)) throw new ApiError(409, '이미 사용 중인 slug입니다.', 'SLUG_TAKEN');
    fail('createForm', error, '폼 저장에 실패했습니다.');
  }
  return data as Form;
}

export async function updateForm(ownerId: string, id: string, patch: UpdateFormInput): Promise<Form | null> {
  assertUuid(id, '폼 ID');
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('stelion_forms')
    .update(patch)
    .eq('id', id)
    .eq('owner_id', ownerId)
    .select(FORM_COLUMNS)
    .maybeSingle();
  if (error) {
    if (isUniqueViolation(error)) throw new ApiError(409, '이미 사용 중인 slug입니다.', 'SLUG_TAKEN');
    fail('updateForm', error, '폼 수정에 실패했습니다.');
  }
  return (data as Form | null) ?? null;
}

/** 삭제된 경우 true, 대상이 없으면 false */
export async function deleteForm(ownerId: string, id: string): Promise<boolean> {
  assertUuid(id, '폼 ID');
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('stelion_forms')
    .delete()
    .eq('id', id)
    .eq('owner_id', ownerId)
    .select('id');
  if (error) fail('deleteForm', error, '폼 삭제에 실패했습니다.');
  return (data ?? []).length > 0;
}

/** 폼이 소유자의 것이 아니면 null (응답 쿼리 전에 항상 거친다) */
async function assertFormOwned(ownerId: string, formId: string): Promise<boolean> {
  return (await getForm(ownerId, formId)) !== null;
}

export async function listResponses(
  ownerId: string,
  formId: string,
  opts: { page: number; limit: number; status?: ResponseStatus },
): Promise<{ responses: FormResponse[]; total: number } | null> {
  if (!(await assertFormOwned(ownerId, formId))) return null;
  const supabase = createAdminClient();
  const from = (opts.page - 1) * opts.limit;
  let query = supabase
    .from('stelion_form_responses')
    .select(RESPONSE_COLUMNS, { count: 'exact' })
    .eq('form_id', formId);
  if (opts.status) query = query.eq('status', opts.status);
  const { data, error, count } = await query
    .order('created_at', { ascending: false })
    .range(from, from + opts.limit - 1);
  if (error) fail('listResponses', error, '응답 목록을 불러오지 못했습니다.');
  return { responses: (data ?? []) as FormResponse[], total: count ?? 0 };
}

export async function getResponse(
  ownerId: string,
  formId: string,
  responseId: string,
): Promise<FormResponse | null> {
  assertUuid(responseId, '응답 ID');
  if (!(await assertFormOwned(ownerId, formId))) return null;
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('stelion_form_responses')
    .select(RESPONSE_COLUMNS)
    .eq('id', responseId)
    .eq('form_id', formId)
    .maybeSingle();
  if (error) fail('getResponse', error, '응답을 불러오지 못했습니다.');
  return (data as FormResponse | null) ?? null;
}

export async function updateResponse(
  ownerId: string,
  formId: string,
  responseId: string,
  patch: UpdateResponseInput,
): Promise<FormResponse | null> {
  assertUuid(responseId, '응답 ID');
  if (!(await assertFormOwned(ownerId, formId))) return null;
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('stelion_form_responses')
    .update(patch)
    .eq('id', responseId)
    .eq('form_id', formId)
    .select(RESPONSE_COLUMNS)
    .maybeSingle();
  if (error) fail('updateResponse', error, '응답 수정에 실패했습니다.');
  return (data as FormResponse | null) ?? null;
}

const RPC_ERRORS: Record<string, { status: number; message: string }> = {
  FORM_NOT_FOUND: { status: 404, message: '폼을 찾을 수 없습니다.' },
  FORM_CLOSED: { status: 409, message: '마감된 폼입니다.' },
  FORM_FULL: { status: 409, message: '정원이 가득 찼습니다.' },
  INVALID_ANSWERS: { status: 400, message: '응답 형식이 올바르지 않습니다.' },
};

/** submit_form_response RPC로 응답을 저장한다 (service_role 전용 — 라우트의 키 검증·buildAnswers를 반드시 거친다.
 * 정원·마감 검사는 DB에서 원자적으로 처리) */
export async function submitFormResponse(
  slug: string,
  answers: FormAnswer[],
  userAgent: string | null,
): Promise<string> {
  const supabase = createAdminClient();
  const { data, error } = await supabase.rpc('submit_form_response', {
    p_slug: slug,
    p_answers: answers,
    p_user_agent: userAgent,
  });
  if (error) {
    const code = Object.keys(RPC_ERRORS).find((c) => error.message?.includes(c));
    if (code) throw new ApiError(RPC_ERRORS[code].status, RPC_ERRORS[code].message, code);
    console.error('[submitFormResponse]', error);
    throw new ApiError(500, '응답 제출에 실패했습니다.');
  }
  return data as string;
}
