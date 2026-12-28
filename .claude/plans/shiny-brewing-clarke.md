> **구현 완료(2026-12-28 커밋됨).** 아래는 당시 계획이며, 003은 이후 사용자가 실행했고 현재 상태는 메모리 `project-003-forms-migration`을 따른다.

# 폼 빌더 API 엔드포인트 추가 (/api-docs 노출)

## Context
이 프로젝트는 단일 클라이언트가 구글폼처럼 입력 필드를 자유롭게 구성해 받고 싶은 정보를 수집하는 서비스다.
프론트(`../stelion_seokman`)는 Supabase에 접근하지 않고, 서버 쪽에서 `X-API-Key`로 이 저장소의 `/api/v1/*`만 호출한다.
현재 `/api-docs`에는 health·blog만 있고, 폼 관련 엔드포인트·쿼리·타입은 없다 (스키마 `003_stelion_forms.sql`만 작성되어 있고 **미실행**).
목표: 폼 CRUD, 공개 폼 조회, 응답 제출, 응답 조회·상태·메모 관리 API를 만들고 `/api-docs`(Swagger)에 노출한다.

## 확정된 결정 (사용자 답변)
- 003은 **미실행** → 003에서 삭제된 테이블 정책을 제거해 정리한 뒤 실행 가능하게 만든다.
- **단일 클라이언트 고정**: owner를 환경변수 `STELION_OWNER_ID`(auth.users의 클라이언트 계정 id)로 고정. 인증은 `X-API-Key`만.
- 범위: **폼 CRUD + 응답 제출**, **응답 조회·상태·메모 관리**. (파일 업로드/Storage는 이번 범위 밖)

## 엔드포인트 (모두 `X-API-Key`, `src/app/api/v1/forms/...`)
정적 폴더가 `[resource]` 동적 라우트보다 우선 매칭되므로 기존 핸들러와 충돌하지 않는다.

| 메서드 | 경로 | 설명 | DB 접근 |
|---|---|---|---|
| GET | `/forms` | 내 폼 목록 (page/limit) | admin, `owner_id = STELION_OWNER_ID` |
| POST | `/forms` | 폼 생성 (slug·title·fields·status…) | admin |
| GET | `/forms/{id}` | 폼 단건 (초안 포함) | admin, owner 필터 |
| PATCH | `/forms/{id}` | 폼 수정 (fields 포함) | admin, owner 필터 |
| DELETE | `/forms/{id}` | 폼 삭제 (응답 cascade) | admin, owner 필터 |
| GET | `/forms/slug/{slug}` | 공개 폼 조회 (`/f/[slug]`용, published만) | **server.ts anon + RLS** |
| POST | `/forms/slug/{slug}/submit` | 응답 제출 | anon `submit_form_response` RPC |
| GET | `/forms/{id}/responses` | 응답 목록 (page/limit, status 필터) | admin, 폼 owner 검증 후 |
| GET | `/forms/{id}/responses/{responseId}` | 응답 단건 | admin |
| PATCH | `/forms/{id}/responses/{responseId}` | `status`·`admin_memo` 수정 | admin |

- 응답 포맷은 기존 관례: 목록 `{ data, total, page, limit }`, 단건 `{ data }`, 에러 `{ error }`(+ 제출 에러는 `code` 추가).
- 공개 읽기는 CLAUDE.md 규칙대로 admin이 아닌 `server.ts`(anon+RLS)로 처리해 draft가 새지 않게 한다.
- 제출 RPC 예외 매핑: `FORM_NOT_FOUND`→404, `FORM_CLOSED`/`FORM_FULL`→409, `INVALID_ANSWERS`→400.

## 구현 파일
- `src/types/form.ts` (신규): `FormField`(type: short_text/long_text/radio/checkbox/dropdown/date/phone/email/consent/file/section/image), `Form`, `FormResponse`, `FormAnswer`.
- `src/libs/forms/validation.ts` (신규): zod로 **런타임 검증** — 폼 본문(slug 정규식 `^[a-z0-9][a-z0-9-]{2,59}$`, fields 배열·옵션 필수 여부), 제출 answers를 폼 fields와 대조(필수값·선택지 포함 여부·타입별 형식, 알 수 없는 fieldId 거부, 크기 제한). 003의 RPC는 배열 여부만 확인하므로 앱에서 보완한다. 이미 있는 `zod ^3.22.4` 사용.
- `src/libs/supabase/queries/forms.admin.ts` (신규): 폼 CRUD, 응답 목록/단건/수정. `posts.admin.ts`의 `assertValidUUID`·에러 로깅 패턴 재사용. 모든 쿼리에 `owner_id` 필터.
- `src/libs/supabase/queries/forms.server.ts` (신규): `getPublishedFormBySlug`, `submitFormResponse`(RPC 호출). `posts.server.ts` 패턴 참고.
- `src/app/api/v1/forms/**/route.ts` (신규): 각 핸들러 첫 줄에서 `validateApiKey(request)`(`src/libs/openapi/auth.ts`), `runtime='nodejs'`, `dynamic='force-dynamic'`, `try/catch`로 500 일반화. params는 기존처럼 `Promise` 방식.
- `src/libs/openapi/schemas/form.schema.ts` (신규): `health.schema.ts`/`blog.schema.ts` 패턴(`import '@/libs/openapi/registry'`, `.openapi('Name')`, `registerPath`)으로 위 10개 경로 등록, POST/PATCH는 `request.body`.
- `src/libs/openapi/dynamic-spec.ts`: `registerHealthPaths(reg)` 아래에 `registerFormPaths(reg)`를 직접 호출 (정적 경로라 `TYPED_SLUGS`/config 토글과 무관하게 항상 노출). `spec.ts`(정적)도 동일하게 추가.
- `src/middleware.ts:21`: 프리플라이트 `Access-Control-Allow-Methods`를 `GET, POST, PATCH, DELETE, OPTIONS`로 확장 (서버 간 호출엔 영향 없으나 일관성 유지).
- `.env.example`, `CLAUDE.md` 환경변수 표: `STELION_OWNER_ID` 추가. 미설정 시 폼 API는 500(서버 설정 오류)으로 처리(`INTERNAL_API_KEY`와 같은 관례).

## 마이그레이션 정리 (`003_stelion_forms.sql`, 미실행이므로 수정)
- 섹션 3에서 004로 삭제된 `news`·`portfolios`·`statkit_products` 정책 3개 제거 (`statkit_posts`, `statkit_content_api_configs` 정책은 유지).
- 실행 순서 문서화: 001 → 002 → 003 → 004(삭제는 폼 스키마와 독립). 004는 003 이후에 실행해도 무방함을 헤더에 명시.
- 알려진 이슈로 기록: 003은 `profiles.role` 기본값을 `client`로 바꾸므로 `profiles.admin.ts`의 `ProfileRole`·`UsersTable` 라벨에 `client`를 반영해야 함 (이번 작업에서 함께 처리하거나 후속으로 분리 — 구현 시 `ProfileRole`에 `'client'`만 추가하는 최소 수정 권장).
- 003 헤더 경고(공유 Supabase 프로젝트 `lrqqxzlxuilwfumitwmc`에서 실행 금지)는 그대로 유지. **실행 전 어느 프로젝트에 연결돼 있는지 사용자 확인 필요.**

## 범위 밖 (후속)
파일 업로드/Storage signed URL, 폼 관리자 화면(`(admin)/forms`), 스팸·rate limit, 클라이언트별 토큰 인증, `requireAdmin` 실 인증 교체. 폼 API는 키 하나로 전 CRUD가 열리므로 키는 프론트 서버에만 두는 전제다.

## 검증
1. `yarn tsc --noEmit`, `yarn build` 통과.
2. `yarn dev` 후 `/api-docs`에서 forms 경로 10개가 보이고 Authorize(X-API-Key)로 Try it out 동작 확인.
3. curl 시나리오 (003 실행·`STELION_OWNER_ID` 설정 후): 폼 생성 → published로 PATCH → `GET /forms/slug/{slug}`(draft일 때 404) → 제출 → 필수값 누락 시 400, 정원 초과 시 409 → 응답 목록 조회 → status/memo PATCH → 키 누락 401.
4. 변경 후 code-reviewer 리뷰(APPROVED) → 커밋. 기존 미커밋 변경(사이드바·이름 변경·004)은 별도 커밋으로 분리.
