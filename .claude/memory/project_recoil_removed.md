---
name: project_recoil_removed
description: stelion_seokman.cms.api에서 recoil을 완전히 제거하고 인증 상태를 react-query로 이전함 (2026-08-31)
metadata: 
  node_type: memory
  type: project
  originSessionId: 8ac3ca28-6ead-4332-adf7-7ba1b7359db4
  modified: 2026-09-17T02:28:21.953Z
---

2026-08-31, stelion_seokman.cms.api에서 `recoil` 의존성을 완전히 제거하고 인증 상태(`useAuth()`/`useUser()` 훅 내부 구현)를 이미 설치돼 있던 `@tanstack/react-query`의 `useQuery(['auth', 'me'])`로 교체했다.

**Why:** recoil의 GitHub 저장소(`facebookexperimental/Recoil`)가 archived 상태이고 마지막 npm 배포가 2023-03-01로 사실상 폐기된 라이브러리였다(자세한 검증 방법은 [[feedback_verify_dependency_versions]] 참고). 실제 recoil 사용처를 뜯어본 결과 `authUserAtom`/`userProfileAtom`/`authLoadingAtom`은 전부 `/api/auth/me` fetch 결과를 캐싱하는 "서버 상태"였을 뿐 진짜 클라이언트 전역 상태가 아니었다. `sessionAtom`은 정의만 있고 실제로는 아무도 값을 set하지 않는 죽은 상태였고, `uiAtom.ts`의 `sidebarOpenAtom`은 어디서도 참조되지 않는 완전한 미사용 코드였다 — 둘 다 이관 없이 그냥 삭제했다. `isAuthenticatedSelector`/`isAdminSelector` 같은 recoil selector는 react-query 전환 후 단순 파생 계산(boolean 식)으로 대체되어 별도 개념이 필요 없어졌다.

**How to apply:** 이 프로젝트에서 recoil, `RecoilRoot`, `RecoilProvider`, `src/store/atoms`, `src/store/selectors`, `src/components/auth/AuthProvider`는 더 이상 존재하지 않으니 언급하지 말 것. 현재 구조:
- 인증 상태: `src/hooks/useAuth.ts` / `src/hooks/useUser.ts` — `AUTH_QUERY_KEY = ['auth', 'me']`를 공유하는 react-query 훅
- 타입: `UserProfile`은 `src/types/auth.ts`로 이동 (예전엔 `src/store/atoms/userAtom.ts`에 있었음)
- 최상위 프로바이더: `src/components/providers/QueryProvider.tsx` (layout.tsx에서 `RecoilProvider`+`AuthProvider`를 대체)
- 프로필 수정처럼 로컬 갱신이 필요한 곳은 `queryClient.setQueryData(AUTH_QUERY_KEY, ...)` 패턴 사용

**⚠️ 후속 조치 필요:** 코드베이스에 체크인된 문서 `CLAUDE.md`("Recoil 상태 접근: ... useAuth()/useUser() 훅 사용")와 `.claude/memory/architecture.md`("Recoil 구조")는 이 변경 이전 내용이라 stale하다. 다음에 이 프로젝트 작업 시 CLAUDE.md 갱신을 사용자에게 제안할 것.
2026-09-17 Serena 온보딩 세션에서 재확인한 결과 `.claude/memory/conversation-insights.md`("Recoil + Client Component 번들링 함정", "Recoil atom으로 전역 UI 동기화 패턴" 섹션)도 동일하게 stale함이 추가로 드러났다 — CLAUDE.md 갱신 제안 시 이 파일도 함께 언급할 것.

**2026-08-31 커밋 완료:** 위 변경사항이 main 브랜치에 커밋(`4f8e2b7`)되어 origin에 푸시됨. 커밋 전 code-reviewer 리뷰에서 `useAuth.ts`/`useUser.ts`의 `staleTime: Infinity` 설정이 "로그아웃 후 재로그인 시 인증 캐시가 갱신되지 않는" 회귀로 지적되어 제거함(기본값 0으로 복귀) — 소프트 내비게이션(`router.push`/서버 액션 `redirect`) 환경에서는 `QueryClient` 인스턴스가 유지되므로 `staleTime: Infinity`를 쓰면 재검증이 영영 발생하지 않는다는 점을 향후 유사 훅 작성 시 유의할 것. 위 CLAUDE.md 갱신은 아직 미완료 상태.

**2026-09-17 Serena 메모리에 최신 구조 반영됨:** `mem:architecture`/`mem:known_drift`(`.serena/memories/`, [[project_serena_mcp_setup]] 참고)가 이 React Query 기반 인증 구조를 정확히 반영해 새로 작성되었다. Serena 도구로 작업할 때는 체크인된 `.claude/memory/`가 아니라 이 Serena 메모리를 우선 신뢰할 것 — 단, CLAUDE.md/architecture.md/conversation-insights.md 자체의 실제 파일 내용은 여전히 미수정 상태다.
