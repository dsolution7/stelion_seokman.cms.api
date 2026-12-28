---
name: project-forms-api
description: 폼 빌더 REST API(/api/v1/forms/*)와 /responses 관리자 메뉴의 설계 결정, 커밋 상태, 미구현·후속 과제
metadata:
  type: project
---

이 서비스는 **한 명의 고정 클라이언트가 구글폼처럼 입력 필드를 자유롭게 구성해 정보를 수집**하는 용도다(사용자 정의, 2026-12-28). 프론트 `../stelion_seokman`은 서버에서 `X-API-Key`로 이 API만 호출한다.

설계 결정(사용자 확정):
- 소유자 = env `STELION_OWNER_ID`(auth.users UUID) 고정. 인증은 `X-API-Key` 하나뿐이라 키 하나로 폼 CRUD·응답 관리까지 전부 열린다 → 키는 프론트 서버에만 둔다.
- 범위: 폼 CRUD + 응답 제출 + 응답 조회·상태·메모 PATCH. 파일 업로드/Storage는 제외.
- 쓰기·관리 읽기는 admin 클라이언트 + `owner_id` 필터, 공개 폼 조회(`/forms/slug/{slug}`, published만)만 anon + RLS.
- 코드: `src/libs/forms/{errors,validation,owner,route}.ts`, `queries/forms.admin.ts`·`forms.server.ts`, `schemas/form.schema.ts`. 문서는 `/api-docs`에서 Health·Forms·Blog·Users 태그로 분리.
- 관리자 화면: 사이드바 "폼 응답" → `/responses`(`(admin)/responses/page.tsx`). 폼 탭 선택, 응답 목록(`<details>` 펼침), 20건 페이징. **조회 전용** — 상태·메모 수정은 REST API로만 가능.

커밋 상태(2026-12-28): 폼 API `302551c`, 003 멱등 `2f5a880`, OpenAPI 태그 `27180b7`, 그 뒤 `/responses` 메뉴·PostForm 플로팅 액션 바·UsersTable 케밥 z-index 수정까지 모두 커밋·푸시됨. 작업 트리에 남은 `.mcp.json`·`layout.tsx`·`sign/in/page.tsx`는 이 작업과 무관한 사용자 변경이니 커밋하지 말고 경로를 지정해 커밋할 것.

후속/미구현: 응답 상태·메모 수정 UI, 폼 빌더 관리 화면, 파일 업로드, rate limit, `ProfileRole`에 `'client'` 추가, 진짜 인증(`requireAdmin`·`mock-auth` 교체), `spec.ts`는 죽은 코드·태그 목록 중복(공용 `tags.ts` 후보), `.env.example`에 `STELION_OWNER_ID` 추가(사용자가 직접 — `.env*`는 권한상 막혀 있다).

⚠️ 후속 조치 필요(CLAUDE.md가 낡음): "프로젝트 정의"·"Supabase 스키마" 표·`ADMIN_PATHS` 서술이 아직 orders/quotes/products/portfolio를 포함하고, `/responses`·폼 API가 반영되어 있지 않다. 다음 세션에서 갱신을 제안할 것.

**Why:** 키 하나로 전 CRUD가 열리는 구조와 조회 전용 화면이라는 범위는 코드만 봐서는 의도인지 미완성인지 구분되지 않는다.

**How to apply:** 폼 관련 요청이 오면 이 결정을 전제로 한다(클라이언트별 토큰, 다중 소유자 등은 새 결정이 필요). 관련: [[project-003-forms-migration]].
