# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@docs/TECH-STACK-PRIORITY.md

## 프로젝트 정의

**stelion_seokman.cms.api**는 방문자용 홈페이지가 아니라, 별도로 운영되는 일반 홈페이지(고객용 프론트엔드)에 노출할 콘텐츠를 관리하는 **헤드리스 CMS 관리자(Admin) 서비스**다.

- 관리자가 `(admin)` 라우트 그룹(블로그·상품·포트폴리오·주문·견적·회원)에서 콘텐츠를 CRUD한다.
- `/settings`에서 리소스별로 `/api/v1/{resource}` REST API 노출 여부를 토글한다 (`statkit_content_api_configs` 테이블 한 행 = 노출 설정 하나, 코드 배포 불필요).
- 활성화된 콘텐츠는 `X-API-Key` 인증 기반 공개 REST API(`/api/v1/*`)로 노출되고, 외부의 일반 홈페이지가 이를 호출해 화면에 표시한다.
- 새 기능을 만들 때는 이 정의를 기준으로 판단한다: 관리자 화면 기능인가, 공개 API 기능인가에 따라 인증·클라이언트·RLS 취급이 달라진다.

## 저장소 역할 분담 (절대 규칙)

| 저장소 | 역할 | Supabase |
|---|---|---|
| **stelion_seokman.cms.api** (이 저장소) | Supabase에 접근하는 **유일한** 곳. DB 조회·쓰기·Storage·RLS·마이그레이션, 관리자 화면, 프론트가 호출할 API | 접근한다 |
| `../stelion_seokman` | 사용자 화면(프론트엔드)만. 공개 프로필, 공개 폼 `/f/[slug]`, 클라이언트용 폼 빌더 화면 | **접근하지 않는다** |

- 프론트(`stelion_seokman`)가 필요로 하는 데이터는 전부 이 저장소의 HTTP API로 제공한다. 프론트에서 Supabase를 직접 부르는 방식으로 해결하지 않는다 — 필요한 엔드포인트가 없으면 여기서 만든다.
- 프론트는 이 API를 **자기 서버 쪽**(Route Handler·Server Component)에서 `X-API-Key`를 붙여 호출한다. 그래서 이 저장소의 API는 브라우저 직접 호출을 전제로 설계하지 않는다(키를 브라우저에 두지 않음).
- 기존 `/api/v1/[resource]`는 GET 전용 동적 핸들러다. 폼 저장·응답 제출처럼 **쓰기**가 필요한 프론트 기능은 이 동적 핸들러에 끼워 넣지 말고 리소스 전용 라우트를 따로 만든다(예: `src/app/api/v1/forms/...`). 쿼리는 아래 "데이터 접근 규칙"대로 `src/libs/supabase/queries/`에 둔다.
- Supabase 키(anon/publishable, service_role/secret)는 이 저장소의 `.env.local`에만 둔다. 프론트 저장소에는 넣지 않는다.
- 스키마·RLS·마이그레이션은 모두 이 저장소의 `supabase/migrations/`에서 관리한다(프론트 전용 테이블 포함, 예: `003_stelion_forms.sql`).

이 저장소는 `GOSPELFIX/service/statkit.cms.api`를 git 기록 없이 복사해 시작했다. DB 테이블 접두사 `statkit_`은 코드·마이그레이션과 함께 그대로 유지되어 있으며, `.mcp.json`의 Supabase MCP는 2026-12-28부터 별도 프로젝트(`ckihpdpbsvjnliyahclb`, `read_only=true`)를 가리킨다. 앱 런타임이 쓰는 `.env.local`의 DB가 같은 프로젝트인지는 확인되지 않았으니 DB 작업 전에 대상 프로젝트를 확인한다.

## 명령어

```bash
yarn dev        # 개발 서버 (http://localhost:3001)
yarn build      # 프로덕션 빌드
yarn start      # 프로덕션 서버 실행
yarn lint       # ESLint
yarn tsc --noEmit   # 타입 체크 (스크립트 없음, CI가 이 명령으로 실행)
yarn pretty     # Prettier (src/**/*.{ts,js,tsx,jsx} 포맷)
yarn shadcn add <component>   # shadcn/ui 컴포넌트 추가
```

> **npm 사용 절대 금지.** 패키지 설치·스크립트 실행은 전부 `yarn`으로 한다.

단일 테스트 실행 스크립트는 아직 없다(`package.json`에 `test` 스크립트 미정의). Husky `pre-commit`은 `lint-staged`만 실행하며, `yarn test` 줄은 테스트 인프라 부재로 현재 주석 처리되어 비활성 상태다(`.husky/pre-commit` 15행) — 테스트 러너 도입 시 이 줄의 주석을 해제할 것. (같은 훅의 `main/` 빌드 분기는 이 저장소에 `main/` 디렉터리가 없어 항상 스킵된다.)

CI(`.github/workflows/ci.yml`)는 `main` push/PR 시 `yarn tsc --noEmit` → `yarn lint` → `yarn build` 순서로 돌며, 빌드에 `NEXT_PUBLIC_SUPABASE_URL`/`NEXT_PUBLIC_SUPABASE_ANON_KEY` GitHub Secrets가 필요하다.

## 환경변수

`.env.local`에 설정 (`.env.example` 참고, 값 확인은 Supabase 대시보드 → Settings → API Keys):

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=     # 서버 전용. src/libs/supabase/admin.ts가 사용 — RLS 우회 키, 절대 클라이언트 노출 금지
INTERNAL_API_KEY=              # 공개 REST API(/api/v1/*) 인증 키. 없으면 해당 요청 전부 500
STELION_OWNER_ID=              # 폼 빌더 API(/api/v1/forms/*)의 소유 클라이언트 auth.users id(UUID). 없거나 형식이 틀리면 폼 관리 API는 500
MOCK_EMAIL=
MOCK_PASSWORD=                 # 아래 "인증 현재 상태" 참고 — mock 로그인 자격 증명
GOOGLE_OAUTH_ID / GOOGLE_OAUTH_SECRET
KAKAO_CLIENT_ID / KAKAO_CLIENT_SECRET
```

OAuth(Google/Kakao)는 Supabase 대시보드 → Authentication → Providers에서 활성화한다.

## 아키텍처

### 인증 — 현재 상태는 전체가 mock (⚠️ 실 Supabase 세션 아님)

이 저장소를 만질 때 가장 먼저 알아야 할 사실: **로그인 시스템 전체가 아직 mock이다.** 실제 Supabase Auth 세션 검증은 어디에도 연결되어 있지 않다.

- `src/app/sign/in/actions.ts`의 `signInAction()`은 입력값을 `MOCK_EMAIL`/`MOCK_PASSWORD` 환경변수와 문자열 비교만 하고, 통과하면 `mock-auth=true` 쿠키를 심는다.
- `src/middleware.ts`는 이 `mock-auth` 쿠키 유무만으로 `ADMIN_PATHS`(`/users`, `/orders`, `/quotes`, `/blog`, `/products`, `/portfolio`, `/profile`, `/settings`)와 `/api-docs`, `/api/auth/me`를 보호한다.
- `src/app/api/auth/me/route.ts`는 `mock-auth` 쿠키가 있으면 하드코딩된 `MOCK_USER`/`MOCK_PROFILE`(`id: 'mock-user-id'`)을 반환하고, 없으면 401을 반환한다.
- `src/libs/supabase/middleware.ts`의 `updateSession()`(실제 Supabase 쿠키 세션 갱신 로직)은 **정의만 있고 어디서도 호출되지 않는다.** 실서비스 전환 시 위 세 지점을 이 함수 기반 검증으로 교체하는 것이 최우선 작업이다.
- 클라이언트 상태 관리는 **react-query**로 이뤄진다: `src/hooks/useAuth.ts`가 `/api/auth/me`를 `useQuery(["auth", "me"])`로 구독하고, `src/hooks/useUser.ts`는 같은 쿼리 캐시를 `setQueryData`로 갱신하는 `setProfile`을 제공한다. (Recoil은 완전히 제거되었다 — `src/store/`, `AuthProvider` 등은 더 이상 존재하지 않으며, 컴포넌트는 항상 `useAuth()` / `useUser()`만 사용한다.)

**isMock 패턴** (Supabase 실제 인증 연결 전까지 유지해야 하는 필수 가드):

```ts
const isMock = profile.id === "mock-user-id";
if (!isMock) await updateProfile(profile.id, fullName); // mock-user-id는 실제 profiles row가 없어 쓰기가 실패/RLS 차단됨
setUserProfile((prev) => (prev ? { ...prev, full_name: fullName } : prev)); // react-query 캐시는 항상 갱신
```

Server Action + `admin.ts`(service_role, RLS 우회) 조합으로 쓰는 CMS 뮤테이션(`createPost`/`updatePost`/`deletePost` 등)은 mock 여부와 무관하게 동작하므로 isMock 체크가 필요 없다. isMock 체크는 **Client Component에서 anon key로 직접 Supabase를 호출하는 경로**에만 필요하다.

### Supabase 클라이언트 분리

| 파일                              | 키               | 용도                                                      |
| --------------------------------- | ---------------- | --------------------------------------------------------- |
| `src/libs/supabase/client.ts`     | anon key         | `'use client'` 컴포넌트                                   |
| `src/libs/supabase/server.ts`     | anon key         | Server Component, 공개 API 읽기 (RLS 적용)                |
| `src/libs/supabase/admin.ts`      | service_role key | Server Action 뮤테이션, RLS 우회가 필요한 admin 쓰기 작업 |
| `src/libs/supabase/middleware.ts` | —                | `updateSession()` 정의만 존재, 아직 미들웨어에서 미호출   |

- 쓰기(insert/update/delete)는 항상 `admin.ts` 경유 — anon key는 RLS에 차단된다.
- **공개 API의 읽기에는 `admin.ts`를 쓰지 않는다** — RLS가 우회되어 비활성/비공개 데이터까지 노출될 수 있다. 공개 읽기는 `server.ts`(anon key + RLS)를 사용한다.

### 데이터 접근 규칙 (절대 규칙)

Supabase 쿼리(`select`/`insert`/`update`/`delete`)는 반드시 `src/libs/supabase/queries/` 안의 파일에서만 작성한다. 컴포넌트·페이지에서 `createClient()`를 직접 불러 인라인 쿼리를 짜지 않는다. 쿼리 함수는 도메인(리소스)별로 파일을 분리한다 — 예: `posts.ts`(브라우저 anon), `posts.server.ts`(서버 anon, 공개 API용), `posts.admin.ts`(service_role, CMS 쓰기용).

`'use server'` 파일(`actions.ts`)에는 **뮤테이션 함수만** 둔다 (`createXxx`/`updateXxx`/`deleteXxx`). 읽기 함수(`getAllXxx`/`getXxxById`)를 Server Action으로 노출하지 않는다 — Server Component에서 `queries/`를 직접 import해 읽는다. Server Action으로 읽기를 감싸면 불필요한 HTTP POST 왕복이 생긴다.

```ts
// actions.ts
'use server';
export async function createPostAction(...) { return createPost(...); }

// page.tsx (Server Component)
import { getAllPosts } from '@/libs/supabase/queries/posts.admin';
const posts = await getAllPosts();
```

### 동적 REST API 토글 시스템

이 서비스의 핵심 기능: 관리자가 콘텐츠 타입을 만들면 **코드 배포 없이** REST API로 노출할 수 있다.

- `statkit_content_api_configs` 테이블 한 행이 리소스 하나(`resource_slug`, `table_name`, `is_enabled` 등)를 정의한다.
- `/settings`의 `ApiConfigCard`가 `is_enabled`를 토글한다.
- `src/app/api/v1/[resource]/route.ts`, `.../[identifier]/route.ts`가 **단일 동적 핸들러**로 모든 활성화된 리소스의 목록/단건 조회를 처리한다 — 새 리소스 추가 시 라우트 코드를 새로 짤 필요가 없다.
- `GET /api/openapi.json`(`src/libs/openapi/dynamic-spec.ts`)이 활성화된 리소스만 반영해 OpenAPI 스펙을 매 요청 동적 생성하고, `/api-docs`(Swagger UI)가 이를 렌더링한다.
- 공개 API 인증은 관리자 세션이 아니라 `X-API-Key` 헤더다(`src/libs/openapi/auth.ts`의 `validateApiKey()` ↔ `INTERNAL_API_KEY`). 키 누락 시 500(서버 설정 오류), 불일치 시 401.
- 폼 빌더 API(`/api/v1/forms/*` 중 slug 조회·제출 제외)는 `X-API-Key`에 더해 `Authorization: Bearer <Supabase access token>`을 요구한다. `src/libs/auth/session.ts`의 `verifyBearer()`가 토큰을 Supabase에 검증하고 `profiles.role`이 `admin`·`client`인지 확인한 뒤, 그 사용자 id를 소유자로 쓴다. `X-API-Key`는 "프론트 서버가 보낸 요청"만 증명하므로 소유자 판단에 쓰지 않는다.
- 토큰은 `POST /api/v1/auth/login`·`refresh`·`logout`으로 발급·갱신·폐기한다. 프론트(stelion_seokman)는 이를 자기 서버에서 호출해 httpOnly 쿠키에 보관한다. 이 저장소 관리자 화면의 mock 로그인과는 별개다.
- 계정은 Supabase 대시보드에서 직접 만든다(003 이후 기본 role `client`). 공개 가입(Sign-ups)은 꺼 둔다 — 켜 두면 누구나 가입해 `client`로 빌더에 들어온다.

**⚠️ 알려진 스키마 드리프트**: `002_statkit_prefix_tables.sql`의 `statkit_content_api_configs` 시드 데이터에서 `portfolio` 리소스의 `table_name`은 `portfolios`(접두사 없음)이지만, 실제 관리자 CRUD(`portfolios.admin.ts`)는 `statkit_portfolios`를 쓴다. 현재 `portfolio`의 `is_enabled`가 `false`라 영향 없지만, 이 리소스를 활성화하기 전에 `table_name`을 `statkit_portfolios`로 맞춰야 한다.

### CORS

CORS는 `src/middleware.ts` 한 곳에서만 관리한다 (`next.config.mjs`의 `headers()`는 미사용 — 정적 문자열만 지원해 동적 제어 불가). `/api/v1/*`, `/api/openapi.json`에 한해 `Access-Control-Allow-Origin: *`로 모든 origin을 허용하고, 실제 보안은 `X-API-Key` 검증이 담당한다. OPTIONS 프리플라이트는 `isPublicApiPath()`를 통과한 경로에서만 204로 응답하고 그 외 경로는 405를 반환한다.

### Path Alias

`@/` → `src/` (tsconfig paths). shadcn/ui의 utils 경로는 기본값 `@/lib/utils`가 아니라 **`@/libs/utils`**다 — 새 shadcn 컴포넌트 추가 후 생성된 import 경로를 확인해서 고쳐야 한다.

## Supabase 스키마

로컬 CLI 마이그레이션은 쓰지 않는다. `supabase/migrations/`에 DDL을 정의해두고 Supabase 대시보드 SQL Editor에서 직접 실행한다.

| 테이블                        | 관리 페이지          | 비고                                                                                                                                                                                   |
| ----------------------------- | -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `profiles`                    | `/users`, `/profile` | `handle_new_user()` 트리거로 가입 시 자동 생성. ⚠️ 001 DDL 기준 기본값이 `role='admin'`이고, 본인 행 update 정책의 `WITH CHECK`가 `auth.uid() = id`뿐이라 `role` 변경이 막혀 있지 않다(로그인 사용자가 스스로 admin 가능). 실 인증 연결 전에 보정 필요 — `.claude/memory/supabase_schema.md` 참고 |
| `statkit_posts`               | `/blog`              | 블로그 글                                                                                                                                                                              |
| `statkit_products`            | `/products`          | 상품                                                                                                                                                                                   |
| `statkit_portfolios`          | `/portfolio`         | 포트폴리오 (위 스키마 드리프트 참고)                                                                                                                                                   |
| `orders`                      | `/orders`            | 주문                                                                                                                                                                                   |
| `quote_submissions`           | `/quotes`            | 견적 문의                                                                                                                                                                              |
| `statkit_content_api_configs` | `/settings`          | 리소스별 REST API 노출 설정                                                                                                                                                            |

신규 콘텐츠 테이블은 `statkit_` 접두사 명명 규칙(`002_statkit_prefix_tables.sql`에서 도입)을 따른다.

## 상세 문서

| 주제 | 파일 |
| --- | --- |
| 프로젝트 문서 (PRD·로드맵·기술 스택 우선순위) | `docs/PRD.md`, `docs/ROADMAP.md`, `docs/TECH-STACK-PRIORITY.md` |
| 컴포넌트·폼(react-hook-form)·스타일링·Next.js 14·디렉터리 구조 가이드 | `docs/guides/*.md` |
| 동적 REST API 토글 · 관리 페이지별 적용 상태 | `.claude/memory/project_dynamic_api.md` |
| 테이블↔resource_slug 매핑 · 스키마 드리프트 · RLS 주의점 (DDL 원본은 `supabase/migrations/`) | `.claude/memory/supabase_schema.md` |
| CORS 설정 패턴 | `.claude/memory/cors_setup.md` |
| 커밋 워크플로우 (code-reviewer APPROVED 후 커밋) | `.claude/memory/feedback_commit_workflow_agents.md` |

DB 스키마·쿼리·RLS·마이그레이션 작업은 `supabase-db-architect` 서브에이전트에 위임한다(`.claude/memory/feedback_db_subagent.md`).
