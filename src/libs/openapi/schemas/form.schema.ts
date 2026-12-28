import { z } from 'zod';
import type { OpenAPIRegistry } from '@asteasolutions/zod-to-openapi';
import '@/libs/openapi/registry'; // ensures extendZodWithOpenApi(z) runs
import {
  createFormSchema,
  formFieldSchema,
  submitBodySchema,
  updateFormSchema,
  updateResponseSchema,
} from '@/libs/forms/validation';
import { loginBodySchema, refreshBodySchema } from '@/libs/auth/validation';
import { FORM_STATUSES, RESPONSE_STATUSES } from '@/types/form';

const uuid = z.string().uuid();

const FormFieldSchema = formFieldSchema.openapi('FormField');

const FormSchema = z
  .object({
    id: uuid,
    slug: z.string().openapi({ example: 'consult-request' }),
    title: z.string().openapi({ example: '상담 신청' }),
    description: z.string().nullable(),
    fields: z.array(FormFieldSchema),
    status: z.enum(FORM_STATUSES),
    max_responses: z.number().int().nullable(),
    close_at: z.string().datetime().nullable(),
    success_message: z.string().nullable(),
    created_at: z.string().datetime(),
    updated_at: z.string().datetime(),
  })
  .openapi('Form');

const PublicFormSchema = FormSchema.pick({
  id: true,
  slug: true,
  title: true,
  description: true,
  fields: true,
  success_message: true,
})
  .extend({ is_open: z.boolean().openapi({ description: '마감일 기준 제출 가능 여부 (정원 초과는 제출 시 409로 안내)' }) })
  .openapi('PublicForm');

const FormAnswerSchema = z
  .object({
    fieldId: z.string(),
    label: z.string(),
    type: z.string(),
    value: z.union([z.string(), z.boolean(), z.array(z.string())]),
  })
  .openapi('FormAnswer');

const FormResponseSchema = z
  .object({
    id: uuid,
    form_id: uuid,
    answers: z.array(FormAnswerSchema),
    status: z.enum(RESPONSE_STATUSES),
    admin_memo: z.string().nullable(),
    user_agent: z.string().nullable(),
    created_at: z.string().datetime(),
    updated_at: z.string().datetime(),
  })
  .openapi('FormResponse');

const ErrorSchema = z
  .object({ error: z.string(), code: z.string().optional() })
  .openapi('FormError');

const list = <T extends z.ZodTypeAny>(item: T) =>
  z.object({
    data: z.array(item),
    total: z.number().int(),
    page: z.number().int(),
    limit: z.number().int(),
  });

const json = <T extends z.ZodTypeAny>(schema: T) => ({ 'application/json': { schema } });
const err = (description: string) => ({ description, content: json(ErrorSchema) });

const R401 = err('인증 실패 (X-API-Key 불일치, 또는 Bearer 토큰 없음·만료)');
const R403 = err('폼 빌더 권한이 없는 계정 (FORBIDDEN_ROLE)');
const R400 = err('요청 값 오류');
const R404 = err('대상을 찾을 수 없음');

const idParam = z.object({ id: uuid.openapi({ description: '폼 ID' }) });
const slugParam = z.object({
  slug: z.string().openapi({ description: '폼 slug', example: 'consult-request' }),
});
const pagingQuery = z.object({
  page: z.coerce.number().int().min(1).optional().openapi({ example: 1 }),
  limit: z.coerce.number().int().min(1).max(50).optional().openapi({ example: 10 }),
});

export function registerFormPaths(reg: OpenAPIRegistry) {
  // 소유자 경로는 X-API-Key + 로그인 사용자의 Supabase access token을 함께 요구한다
  reg.registerComponent('securitySchemes', 'BearerAuth', {
    type: 'http',
    scheme: 'bearer',
    description: 'POST /api/v1/auth/login 응답의 access_token',
  });
  const security = [{ ApiKeyAuth: [], BearerAuth: [] }];
  const publicSecurity = [{ ApiKeyAuth: [] }];
  const tags = ['Forms'];
  const authTags = ['Auth'];

  const SessionSchema = z
    .object({
      access_token: z.string(),
      refresh_token: z.string(),
      expires_at: z.number().int().openapi({ description: '만료 시각 (unix seconds)' }),
      user: z.object({
        id: uuid,
        email: z.string().nullable(),
        role: z.enum(['admin', 'client']),
      }),
    })
    .openapi('AuthSession');

  reg.registerPath({
    method: 'post',
    path: '/api/v1/auth/login',
    tags: authTags,
    summary: '폼 빌더 로그인',
    description: 'Supabase 이메일·비밀번호 로그인. profiles.role이 admin·client인 계정만 통과합니다.',
    security: publicSecurity,
    request: { body: { required: true, content: json(loginBodySchema) } },
    responses: {
      200: { description: '세션', content: json(z.object({ data: SessionSchema })) },
      400: R400,
      401: err('X-API-Key 불일치 또는 로그인 실패 (INVALID_CREDENTIALS)'),
      403: R403,
    },
  });

  reg.registerPath({
    method: 'post',
    path: '/api/v1/auth/refresh',
    tags: authTags,
    summary: '세션 갱신',
    security: publicSecurity,
    request: { body: { required: true, content: json(refreshBodySchema) } },
    responses: {
      200: { description: '새 세션', content: json(z.object({ data: SessionSchema })) },
      400: R400,
      401: err('refresh token 만료 (UNAUTHENTICATED)'),
      403: R403,
    },
  });

  reg.registerPath({
    method: 'post',
    path: '/api/v1/auth/logout',
    tags: authTags,
    summary: '로그아웃',
    description: 'Bearer 토큰의 세션을 무효화합니다. 토큰이 이미 만료돼도 204입니다.',
    security: publicSecurity,
    responses: { 204: { description: '로그아웃됨' }, 401: R401 },
  });

  reg.registerPath({
    method: 'get',
    path: '/api/v1/forms',
    tags,
    summary: '폼 목록',
    security,
    request: { query: pagingQuery },
    responses: {
      200: { description: '폼 목록', content: json(list(FormSchema)) },
      401: R401,
    },
  });

  reg.registerPath({
    method: 'post',
    path: '/api/v1/forms',
    tags,
    summary: '폼 생성',
    description: '필드(fields)를 자유롭게 구성해 새 폼을 만듭니다. slug는 공개 URL(`/f/{slug}`)에 쓰입니다.',
    security,
    request: { body: { required: true, content: json(createFormSchema) } },
    responses: {
      201: { description: '생성됨', content: json(z.object({ data: FormSchema })) },
      400: R400,
      401: R401,
      409: err('slug 중복 (SLUG_TAKEN)'),
    },
  });

  reg.registerPath({
    method: 'get',
    path: '/api/v1/forms/{id}',
    tags,
    summary: '폼 단건 조회 (초안 포함)',
    security,
    request: { params: idParam },
    responses: {
      200: { description: '폼', content: json(z.object({ data: FormSchema })) },
      400: R400,
      401: R401,
      404: R404,
    },
  });

  reg.registerPath({
    method: 'patch',
    path: '/api/v1/forms/{id}',
    tags,
    summary: '폼 수정',
    description: '보낸 키만 수정합니다. `fields`를 보내면 필드 목록 전체가 교체됩니다.',
    security,
    request: { params: idParam, body: { required: true, content: json(updateFormSchema) } },
    responses: {
      200: { description: '수정된 폼', content: json(z.object({ data: FormSchema })) },
      400: R400,
      401: R401,
      404: R404,
      409: err('slug 중복 (SLUG_TAKEN)'),
    },
  });

  reg.registerPath({
    method: 'delete',
    path: '/api/v1/forms/{id}',
    tags,
    summary: '폼 삭제',
    description: '폼과 해당 폼의 모든 응답이 함께 삭제됩니다.',
    security,
    request: { params: idParam },
    responses: { 204: { description: '삭제됨' }, 400: R400, 401: R401, 404: R404 },
  });

  reg.registerPath({
    method: 'get',
    path: '/api/v1/forms/slug/{slug}',
    tags,
    summary: '공개 폼 조회 (published만)',
    description: '방문자용 폼 화면(`/f/{slug}`)이 호출합니다. 초안·마감 처리된 폼은 404입니다.',
    security: publicSecurity,
    request: { params: slugParam },
    responses: {
      200: { description: '공개 폼', content: json(z.object({ data: PublicFormSchema })) },
      401: R401,
      404: R404,
    },
  });

  reg.registerPath({
    method: 'post',
    path: '/api/v1/forms/slug/{slug}/submit',
    tags,
    summary: '응답 제출',
    description:
      '필드 id별 값을 제출합니다. 필수값·선택지·형식은 서버가 폼 정의와 대조해 검증합니다.',
    security: publicSecurity,
    request: { params: slugParam, body: { required: true, content: json(submitBodySchema) } },
    responses: {
      201: {
        description: '제출됨',
        content: json(
          z.object({ data: z.object({ id: uuid, success_message: z.string().nullable() }) }),
        ),
      },
      400: err('검증 실패 (INVALID_BODY / INVALID_ANSWERS)'),
      401: R401,
      404: R404,
      409: err('마감 또는 정원 초과 (FORM_CLOSED / FORM_FULL)'),
    },
  });

  reg.registerPath({
    method: 'get',
    path: '/api/v1/forms/{id}/responses',
    tags,
    summary: '응답 목록',
    security,
    request: {
      params: idParam,
      query: pagingQuery.extend({ status: z.enum(RESPONSE_STATUSES).optional() }),
    },
    responses: {
      200: { description: '응답 목록', content: json(list(FormResponseSchema)) },
      400: R400,
      401: R401,
      404: R404,
    },
  });

  const responseParams = z.object({ id: uuid.openapi({ description: '폼 ID' }), responseId: uuid });

  reg.registerPath({
    method: 'get',
    path: '/api/v1/forms/{id}/responses/{responseId}',
    tags,
    summary: '응답 단건 조회',
    security,
    request: { params: responseParams },
    responses: {
      200: { description: '응답', content: json(z.object({ data: FormResponseSchema })) },
      400: R400,
      401: R401,
      404: R404,
    },
  });

  reg.registerPath({
    method: 'patch',
    path: '/api/v1/forms/{id}/responses/{responseId}',
    tags,
    summary: '응답 상태·메모 수정',
    security,
    request: { params: responseParams, body: { required: true, content: json(updateResponseSchema) } },
    responses: {
      200: { description: '수정된 응답', content: json(z.object({ data: FormResponseSchema })) },
      400: R400,
      401: R401,
      404: R404,
    },
  });
}
