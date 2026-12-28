---
name: project-003-forms-migration
description: 003_stelion_forms.sql은 2026-12-28 사용자가 DB에 실행함(멱등 버전으로 재실행) — 현재 상태, 미확인 검증 항목, 공유 Supabase 경고
metadata:
  type: project
---

`supabase/migrations/003_stelion_forms.sql`(폼 빌더: `stelion_forms`·`stelion_form_responses`·`submit_form_response` RPC·Storage 버킷 `form-assets`/`form-uploads`)은 **2026-12-28에 사용자가 실행했다.** 처음 실행은 `42710: trigger "stelion_forms_updated_at" already exists`로 중간에 실패했고(이전 시도의 잔재), 이후 `2f5a880`에서 멱등(`drop trigger/policy if exists` 후 생성)으로 고친 버전을 사용자가 "다시 실행했어"라고 확인했다. 트랜잭션은 쓰지 않는다. 004(orders·quote_submissions·products·portfolios 삭제)도 실행 완료.

현재 파일의 보안 결정(리뷰 3회 끝에 APPROVED):
- RPC `submit_form_response`는 **service_role 전용**: `revoke ... from public, anon, authenticated` 후 `grant ... to service_role`. 제출은 `/api/v1/forms/slug/{slug}/submit` → `buildAnswers` 검증 → admin 클라이언트 RPC 호출로만 일어난다.
- `p_answers` NULL 체크, 100개·100000바이트 제한을 RPC에 추가.
- `stelion_forms_owner_all`(클라이언트 직접 쓰기)·`form_uploads_anon_insert` 정책은 두지 않고 이전 버전 정책은 drop으로 정리. `form_assets_owner_*`에 `is_admin()` 추가.
- 003이 `profiles.role` 기본값을 `client`로, role 셀프 변경을 막는 update/insert 정책으로 바꾼다.

**Why:** 함정은 Supabase가 public 스키마 함수에 anon/authenticated 직접 grant를 기본 부여한다는 점이다. `revoke from public`만으로는 anon이 `/rpc`로 호출해 API 키 검증을 우회할 수 있다.

**How to apply:**
- 아직 사용자가 결과를 알려주지 않은 검증 3가지: RPC grantee에 anon/authenticated/PUBLIC 없음, `pg_policies`에 구 정책 잔존 없음, `form-uploads` 버킷이 `public=false`. 이상이 나오면 003에 정리 SQL을 추가한다.
- 첫 관리자 승격(`update public.profiles set role='admin' where email=...`)은 사용자 확인 전이다. (`STELION_OWNER_ID`는 2026-12-28 Bearer 소유자로 바뀌어 필요 없다.)
- 003 헤더의 "공유 Supabase 프로젝트 `lrqqxzlxuilwfumitwmc`에서 실행 금지" 경고는 유지. 사용자가 실제로 어느 프로젝트에 실행했는지는 확인한 적 없다 → [[project-statkit-fork-followups]]. 폼 API 구조는 [[project-forms-api]].
