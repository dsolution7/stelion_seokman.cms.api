import { z } from 'zod';
import { ApiError } from '@/libs/forms/errors';
import {
  FORM_FIELD_TYPES,
  FORM_STATUSES,
  RESPONSE_STATUSES,
  type AnswerValue,
  type FormAnswer,
  type FormField,
} from '@/types/form';

const OPTION_TYPES: readonly string[] = ['radio', 'checkbox', 'dropdown'];
const NON_INPUT_TYPES: readonly string[] = ['section', 'image'];

export const formFieldSchema = z
  .object({
    id: z.string().min(1).max(64),
    type: z.enum(FORM_FIELD_TYPES),
    label: z.string().min(1).max(200),
    description: z.string().max(1000).optional(),
    required: z.boolean().default(false),
    options: z.array(z.string().min(1).max(200)).max(50).optional(),
    imageUrl: z
      .string()
      .url()
      .max(2000)
      .refine((u) => u.startsWith('https://'), 'https URL만 허용됩니다.')
      .optional(),
  })
  .superRefine((f, ctx) => {
    if (OPTION_TYPES.includes(f.type) && !f.options?.length) {
      ctx.addIssue({ code: 'custom', path: ['options'], message: '선택지가 필요합니다.' });
    }
  });

export const formFieldsSchema = z
  .array(formFieldSchema)
  .max(100)
  .superRefine((fields, ctx) => {
    const ids = new Set<string>();
    fields.forEach((f, i) => {
      if (ids.has(f.id)) {
        ctx.addIssue({ code: 'custom', path: [i, 'id'], message: '필드 id가 중복되었습니다.' });
      }
      ids.add(f.id);
    });
  });

const formBodyShape = {
  slug: z.string().regex(/^[a-z0-9][a-z0-9-]{2,59}$/, 'slug는 영소문자·숫자·하이픈 3~60자입니다.'),
  title: z.string().min(1).max(200),
  description: z.string().max(2000).nullable().optional(),
  fields: formFieldsSchema.default([]),
  status: z.enum(FORM_STATUSES).default('draft'),
  max_responses: z.number().int().positive().nullable().optional(),
  close_at: z.string().datetime().nullable().optional(),
  success_message: z.string().max(1000).nullable().optional(),
};

export const createFormSchema = z.object(formBodyShape);

export const updateFormSchema = z
  .object({
    slug: formBodyShape.slug,
    title: formBodyShape.title,
    description: formBodyShape.description,
    fields: formFieldsSchema,
    status: z.enum(FORM_STATUSES),
    max_responses: formBodyShape.max_responses,
    close_at: formBodyShape.close_at,
    success_message: formBodyShape.success_message,
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, '수정할 값이 없습니다.');

export const updateResponseSchema = z
  .object({
    status: z.enum(RESPONSE_STATUSES).optional(),
    admin_memo: z.string().max(2000).nullable().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, '수정할 값이 없습니다.');

export const submitBodySchema = z.object({
  answers: z
    .array(
      z.object({
        fieldId: z.string().min(1).max(64),
        value: z.union([z.string().max(5000), z.boolean(), z.array(z.string().max(500)).max(50)]),
      }),
    )
    .max(100),
});

export type CreateFormInput = z.infer<typeof createFormSchema>;
export type UpdateFormInput = z.infer<typeof updateFormSchema>;
export type UpdateResponseInput = z.infer<typeof updateResponseSchema>;

/** zod 실패를 400 ApiError로 바꾼다 (첫 이슈만 노출) */
export function parseBody<T extends z.ZodTypeAny>(schema: T, data: unknown): z.infer<T> {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  const path = issue.path.join('.');
  throw new ApiError(400, path ? `${path}: ${issue.message}` : issue.message, 'INVALID_BODY');
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function assertUuid(id: string, label = 'id'): void {
  if (!UUID_REGEX.test(id)) throw new ApiError(400, `유효하지 않은 ${label}입니다.`, 'INVALID_ID');
}

export function assertSlug(slug: string): void {
  if (!/^[a-z0-9][a-z0-9-]{2,59}$/.test(slug)) throw new ApiError(404, 'Not Found');
}

const PHONE_REGEX = /^[0-9+\-\s()]{7,20}$/;
const EMAIL_SCHEMA = z.string().email().max(254);

function isEmpty(value: AnswerValue | undefined): boolean {
  if (value === undefined) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0;
  return value === false;
}

function checkValue(field: FormField, value: AnswerValue): string | null {
  const fail = (msg: string) => `${field.label}: ${msg}`;
  switch (field.type) {
    case 'short_text':
      return typeof value === 'string' && value.length <= 500 ? null : fail('500자 이하 문자열이어야 합니다.');
    case 'long_text':
      return typeof value === 'string' ? null : fail('문자열이어야 합니다.');
    case 'email':
      return typeof value === 'string' && EMAIL_SCHEMA.safeParse(value).success
        ? null
        : fail('이메일 형식이 아닙니다.');
    case 'phone':
      return typeof value === 'string' && PHONE_REGEX.test(value) ? null : fail('전화번호 형식이 아닙니다.');
    case 'date':
      return typeof value === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(value) &&
        !Number.isNaN(Date.parse(value))
        ? null
        : fail('YYYY-MM-DD 형식이어야 합니다.');
    case 'radio':
    case 'dropdown':
      return typeof value === 'string' && !!field.options?.includes(value)
        ? null
        : fail('선택지에 없는 값입니다.');
    case 'checkbox':
      return Array.isArray(value) &&
        new Set(value).size === value.length &&
        value.every((v) => field.options?.includes(v))
        ? null
        : fail('선택지에 없는 값이 포함되어 있습니다.');
    case 'consent':
      return typeof value === 'boolean' ? null : fail('true/false여야 합니다.');
    case 'file':
      return typeof value === 'string' && value.length <= 500 ? null : fail('파일 경로 문자열이어야 합니다.');
    default:
      return fail('입력할 수 없는 필드입니다.');
  }
}

/**
 * 제출 answers를 폼 fields와 대조해 검증하고, 저장 형식(라벨·타입 포함)으로 변환한다.
 * DB의 submit_form_response RPC는 배열 여부만 확인하므로 나머지는 여기서 막는다.
 */
export function buildAnswers(
  fields: FormField[],
  submitted: { fieldId: string; value: AnswerValue }[],
): FormAnswer[] {
  const byId = new Map(fields.map((f) => [f.id, f]));
  const seen = new Set<string>();
  const answers: FormAnswer[] = [];

  for (const { fieldId, value } of submitted) {
    const field = byId.get(fieldId);
    if (!field || NON_INPUT_TYPES.includes(field.type)) {
      throw new ApiError(400, `알 수 없는 필드입니다: ${fieldId}`, 'INVALID_ANSWERS');
    }
    if (seen.has(fieldId)) {
      throw new ApiError(400, `중복된 응답입니다: ${field.label}`, 'INVALID_ANSWERS');
    }
    seen.add(fieldId);
    if (isEmpty(value)) continue; // 빈 값은 저장하지 않는다. 필수 여부는 아래 루프에서 일괄 검사
    const problem = checkValue(field, value);
    if (problem) throw new ApiError(400, problem, 'INVALID_ANSWERS');
    answers.push({ fieldId, label: field.label, type: field.type, value });
  }

  for (const field of fields) {
    if (!field.required || NON_INPUT_TYPES.includes(field.type)) continue;
    const given = answers.find((a) => a.fieldId === field.id);
    if (!given || isEmpty(given.value)) {
      throw new ApiError(400, `필수 항목입니다: ${field.label}`, 'INVALID_ANSWERS');
    }
  }

  return answers;
}
