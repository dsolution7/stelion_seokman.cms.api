---
name: project-statkit-fork-followups
description: "stelion_seokman.cms.api는 2026-12-28 statkit.cms.api를 복사해 시작 — 공유 Supabase·statkit_ 접두사 유지 여부 미결정, 이름 잔재, 상속된 .claude/memory의 성격"
metadata:
  node_type: memory
  type: project
  originSessionId: 1c893194-153b-4e98-9a31-5c19a05a8b00
  modified: 2026-12-28T04:07:40.666Z
---

2026-12-28 `GOSPELFIX/service/statkit.cms.api`의 파일을 git 기록 없이 이 저장소로 복사해 초기 커밋(`4910fbb`)을 만들었다. 경로·에이전트 메모리 경로·sandbox conf·`.mcp.json`·`.serena/project.yml`은 새 위치로 고쳤다.

아직 사용자가 결정하지 않은 것:
- DB를 statkit과 계속 공유할지(`lrqqxzlxuilwfumitwmc`) 새 Supabase 프로젝트로 분리할지. **2026-12-28 `.mcp.json`은 새 프로젝트 `ckihpdpbsvjnliyahclb`(read_only)로 바뀌었다.** 앱 런타임(`.env.local`·Vercel·CI 시크릿)이 같은 프로젝트를 가리키는지는 확인되지 않았다(`.env*`는 읽기 권한이 막혀 있음) — 사용자에게 물어볼 것.
- 테이블 접두사 `statkit_`을 유지할지 새 접두사로 바꿀지. 지금은 코드·마이그레이션과 맞추려고 의도적으로 유지 중이다.
(이름 잔재는 2026-12-28 사용자 요청으로 전부 `stelion_seokman.cms.api`로 정리했다. `package.json` name도 포함. 남겨 둔 `statkit` 표기는 원본 저장소의 커밋 해시처럼 출처를 밝히는 곳뿐이다.)

`.claude/memory/`(체크인된 폴더)는 statkit에서 통째로 넘어온 것이다. statkit에서 있었던 일만 적은 기록(`project_recoil_removed`·`project_vercel_skills_advisor`·`feedback_verify_dependency_versions`)은 2026-12-28 사용자 요청으로 삭제했다. 이 세션의 auto memory(이 폴더)는 그와 별개다.

DB 분리 결정은 이제 `003_stelion_forms.sql` 실행의 선행 조건이다(003은 전용 프로젝트를 전제) → [[project-003-forms-migration]].

**Why:** 복사로 시작한 저장소라 "statkit"이라는 글자가 남아 있어도 잔재인지 의도인지 코드만 봐서는 구분되지 않는다. 접두사와 DB 공유는 의도적으로 유지 중이다.

**How to apply:** `statkit_` 테이블명이나 공유 Supabase를 "버그"로 고치려 하지 말고, 바꾸려면 먼저 사용자 결정을 받는다. 결정이 나면 코드·migration·CLAUDE.md·에이전트 문서를 한 번에 바꾸고 이 메모리를 갱신한다. [[user-gospelfix-dev]]
