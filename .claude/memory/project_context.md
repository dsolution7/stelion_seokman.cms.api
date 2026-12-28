---
name: stelion_seokman.cms.api 프로젝트 컨텍스트
description: 프로젝트 목적, 핵심 아키텍처 결정, 자주 겪는 함정
type: project
originSessionId: ac7f3d20-6259-46d8-aa86-9f3ab9d06a46
modified: 2026-08-31T08:03:29.751Z
---
# stelion_seokman.cms.api 프로젝트 컨텍스트

Next.js 14 + Supabase 기반 관리자 CMS 스캐폴드. 2026-12-28 `GOSPELFIX/service/statkit.cms.api`에서 git 기록 없이 파일만 복사해 시작했다(DB 테이블 접두사 `statkit_`은 코드와 함께 그대로 유지). 인증 레이어가 완성된 상태에서 비즈니스 기능만 추가하는 구조.

## 핵심 규칙

- **Supabase 쿼리**: `src/libs/supabase/queries/` 파일에만 작성. 컴포넌트·페이지 인라인 금지.
- **shadcn utils 경로**: `@/libs/utils` (기본값 `@/lib/utils` 아님, 주의)
- **인증 상태**: `useAuth()` / `useUser()` 훅으로만 접근. 2026-08-31부로 내부 구현이 recoil → react-query로 교체됨. 자세한 내용은 [[project_recoil_removed]] 참고.

## 목(Mock) 인증 환경

개발 중 `profile.id === 'mock-user-id'` 조건으로 Supabase 호출을 건너뛴다. 실제 Supabase 연결 후 자동으로 DB 업데이트 활성화.

**Why:** mock-user-id는 실제 UUID가 아니라 DB row가 없어 RLS에 차단됨.
**How to apply:** Supabase 쓰기 작업 전에 반드시 isMock 체크 추가.

## (폐기됨) Recoil + Client Component 번들링 주의

~~Client Component A가 Recoil을 쓰는 Client Component B를 직접 import하면 RecoilRoot를 찾지 못한다.~~ → 2026-08-31 recoil 자체가 프로젝트에서 완전히 제거되어 이 함정은 더 이상 존재하지 않음. [[project_recoil_removed]] 참고. AdminShell이 Sidebar를 직접 import하지 않고 MobileMenuContext로 상태를 공유하는 구조는 남아있지만, 이는 recoil 제약과 무관하게 유지되는 별개의 설계이니 recoil 관련 사유로 재설명하지 말 것.

## 상세 문서 위치

프로젝트 내 `.claude/memory/` 디렉토리에 분야별 상세 문서 있음:
- `architecture.md` — 인증 3중 레이어, Recoil 구조
- `data-access-rules.md` — 쿼리 작성 절대 규칙
- `conversation-insights.md` — 주요 구현 패턴 및 함정
