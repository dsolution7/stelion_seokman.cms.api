---
name: project-003-forms-migration
description: 003_stelion_forms.sql은 2026-12-28 커밋만 됨(미실행) — 공유 Supabase에서 실행 금지, 실행 전 보완할 Major 이슈 목록
metadata:
  type: project
---

`supabase/migrations/003_stelion_forms.sql`(폼 빌더: `stelion_forms`·`stelion_form_responses`·`submit_form_response` RPC·Storage 버킷)은 2026-12-28 `eaf0545`로 **커밋만** 되었고 어느 DB에도 실행되지 않았다. 파일은 이 세션에서 Claude가 쓴 게 아니라 사용자 쪽에서 만들어 둔 것이며, 머리말의 "⚠️ 실행 전 주의" 블록만 리뷰 후 추가했다.

supabase-db-architect 리뷰(2026-12-28) 결론:
- **Critical**: statkit과 공유 중인 프로젝트 `lrqqxzlxuilwfumitwmc`에서 실행하면 statkit의 profiles role 기본값·insert 정책·`statkit_*` 정책이 바뀌고 `is_admin()`을 덮어쓸 수 있다. 실행 후 첫 admin은 수동 승격해야 한다.
- **Major (실행 전 보완)**: profiles에 컬럼 단위 update grant 필요 / 비멱등(trigger·policy `if exists` 없음, 트랜잭션 없음) / 가입만 하면 `client`가 폼 생성 가능 / RPC가 `p_answers` NULL을 통과시킴(`jsonb_typeof(NULL) <> 'array'`는 NULL → if 미진입, 컬럼 not null이 최후 방어) · 크기 제한·필드 검증 없음 / 스팸·rate limit 없음, `for update`로 제출 직렬화 / 익명 업로드 남용 가능.
- **Minor**: cascade 삭제, 공개 select 전체 컬럼 노출, 한글 storage key, PII 보존 정책.

**Why:** 003 머리말은 "스텔리온 전용 Supabase 프로젝트"를 전제하지만 DB 분리는 아직 결정되지 않았다([[project-statkit-fork-followups]]). 마이그레이션은 SQL Editor 수동 실행뿐이라 사람이 막는 것 외에 안전장치가 없다.

**How to apply:** 003 실행·수정 요청이 오면 먼저 대상 프로젝트가 전용인지 확인하고, Major 항목을 supabase-db-architect로 보완한 뒤 실행을 안내한다. 실행되면 [[supabase-schema]]의 role 기본값·셀프 승격 항목을 갱신한다.
