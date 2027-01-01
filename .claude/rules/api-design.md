---
paths:
  - "src/app/api/**/*.ts"
---

# API 설계 규칙

인증(`X-API-Key`, 폼 빌더의 Bearer 검증)과 쿼리 위치(`src/libs/supabase/queries/`)는 CLAUDE.md를 따른다.

## 입력 검증

- body·query·path 파라미터를 받는 엔드포인트는 Zod 스키마로 입력값을 검증한다
- 기존 스키마는 `src/libs/forms/validation.ts`, `src/libs/auth/validation.ts`에 있으며, 새 스키마도 같은 위치에 둔다
- 입력이 없는 엔드포인트(`/api/v1/health`, `/api/openapi.json`)는 검증 대상이 아니다

## 응답 형태

- 성공: `{ data: T }`, 목록은 `{ data: T[], total, page, limit }`
- 실패: `{ error: string }` (HTTP 상태 코드와 함께)
- 예외(기존 형태 유지): `/api/openapi.json`(스펙 원문), `/api/auth/me`(mock 인증), `/api/v1/health`

## 레이트 리밋

- 현재 미구현이다. 도입 시 `src/middleware.ts`에서 공개 엔드포인트에 일괄 적용하는 방향으로 한다
- 서버리스 환경에서는 in-memory 방식이 동작하지 않으므로, 도입 전에 방식을 먼저 정하고 의존성을 추가한다
