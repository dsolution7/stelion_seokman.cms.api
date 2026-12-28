---
name: supabase-schema
description: stelion_seokman.cms.api Supabase 테이블 구성과 resource_slug 매핑 요약 — DDL 원본은 supabase/migrations, 여기엔 요약과 주의점만
metadata:
  type: reference
---

DDL 원본은 `supabase/migrations/001_initial_schema.sql`, `002_statkit_prefix_tables.sql`이다. 이 문서는 DDL을 복제하지 않는다(복제본이 마이그레이션과 어긋나 한 번 폐기됨). 스키마를 바꾸거나 확인할 때는 마이그레이션 파일을 직접 읽고, 설계·RLS 변경은 `supabase-db-architect`에 위임한다. 실행은 로컬 CLI가 아니라 Supabase 대시보드 SQL Editor에서 한다.

## 테이블 ↔ resource_slug ↔ 관리 페이지

> **정정(2026-12-28)**: 004 실행으로 `orders`·`quote_submissions`·`statkit_products`·`statkit_portfolios`·`portfolios`와 해당 `content_api_configs` 행(products/portfolio/orders/quotes)이 삭제되었고 사이드바·페이지·쿼리도 제거됐다. 아래 표의 해당 행은 이력이다. 현재 유지: `profiles`, `statkit_posts`, `statkit_content_api_configs`, 폼 테이블 `stelion_forms`·`stelion_form_responses`(003) → [[project-forms-api]].

| resource_slug | 실제 테이블                             | 경로         | 정의 위치 |
| ------------- | --------------------------------------- | ------------ | --------- |
| blog          | `statkit_posts`                         | `/blog`      | 002       |
| products      | `statkit_products`                      | `/products`  | 002       |
| portfolio     | `statkit_portfolios` (시드는 `portfolios`) | `/portfolio` | 마이그레이션에 없음 (001은 `portfolios`) |
| orders        | `orders`                                | `/orders`    | 001       |
| quotes        | `quote_submissions`                     | `/quotes`    | 001       |
| users         | `profiles`                              | `/users`     | 001       |
| (설정)        | `statkit_content_api_configs`           | `/settings`  | 002       |

002는 `posts`·`products`·`content_api_configs`를 DROP 후 `statkit_` 접두사로 재생성한다. 001의 `news` 구조가 `statkit_posts`가 되었다.

## 주의점

- **스키마 드리프트**: `statkit_portfolios`는 `portfolios.admin.ts` 코드에만 나오고 `supabase/migrations/`에는 정의가 없다(실제 DB에 있는지 대시보드 확인 필요). 또 002 시드의 `portfolio` 행 `table_name`이 `portfolios`(접두사 없음)인데 관리자 CRUD는 `statkit_portfolios`를 쓴다. `is_enabled=false`라 지금은 무해하지만 활성화 전에 `table_name`을 맞출 것. (CLAUDE.md에도 기록됨)
- **profiles.role 기본값**: 001의 DDL은 `default 'admin'`이다(CLAUDE.md도 2026-12-28 이 사실로 정정됨). 실제 DB 값은 대시보드에서 확인할 것 — 기본이 `admin`이면 신규 가입자가 관리자가 되므로 보안 문제다.
- **role 셀프 승격 가능성**: 001의 `Users can update own profile` 정책은 `auth.uid() = id`뿐이라 `role` 변경을 막지 못한다. 기본값을 `client`로 바꾸고 role 변경을 막는 보정은 `003_stelion_forms.sql`에 들어 있으나 2026-12-28 실행됨(검증 결과는 사용자 미확인) → [[project-003-forms-migration]].
- **삭제된 `posts` 테이블을 쓰는 쿼리**: 002가 `posts`를 DROP했는데 `queries/posts.ts`·`posts.server.ts`는 아직 `.from('posts')`를 조회한다(2026-12-28 확인). 호출 경로가 살아 있으면 런타임 오류다.
- **`news` 잔존**: 002는 `posts`만 DROP하고 001의 `news`는 건드리지 않으며 `statkit_posts`로 데이터도 옮기지 않는다. 기존 DB에는 `news`가 남아 있을 수 있다.
- **관리자 판별**: JWT `role` 클레임은 Supabase가 항상 `authenticated`를 반환해 쓸 수 없다. `profiles.role = 'admin'` 조회로 판별한다(001의 `quote_submissions` 정책 참고).
- `statkit_*` 테이블의 `authenticated` 전체 허용 정책(`using (true)`)은 로그인한 모든 사용자에게 쓰기를 열어 둔다. 실제 인증이 연결되면 admin 한정으로 좁혀야 한다. 지금은 쓰기가 `admin.ts`(service_role)로만 일어난다.
- ~~공개 API 읽기는 `server.ts`(anon + RLS)이므로 공개용 select 정책이 노출 경계다.~~ **정정(2026-12-28)**: `/api/v1`은 `queries/content-api-configs.ts`에서 `createAdminClient`(service_role)로 읽는다. RLS가 노출 경계가 아니며, 노출 범위는 쿼리 코드의 필터에만 달려 있다. ⚠️ 후속 조치 필요: CLAUDE.md "Supabase 클라이언트 분리"의 "공개 읽기는 `server.ts`" 서술이 실제 코드와 다름 — 코드를 고칠지 문서를 고칠지 사용자 결정 필요.

관련: `project_dynamic_api.md`, `feedback_db_subagent.md`
