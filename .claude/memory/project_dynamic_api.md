---
name: 동적 REST API 토글 시스템
description: content_api_configs 테이블 기반 동적 라우트 + 각 관리 페이지 헤더 토글 버튼 아키텍처
type: project
originSessionId: 99b10be6-3c7d-44b2-a7e1-949699fac39c
---
# 동적 REST API 토글 시스템

**Why:** 콘텐츠 유형마다 route.ts를 수동 추가하는 대신, DB 행 하나로 API 노출을 제어하기 위해 도입.
**How to apply:** 새 콘텐츠 유형에 API가 필요하면 코드 변경 없이 `content_api_configs` 테이블에 행만 INSERT.

> **정정(2026-12-28)**: 아래 표의 테이블명(`news`·`products` 등)은 002 이전 기준이다. 현재 매핑은 [[supabase-schema]]를 본다. 또 동적 핸들러의 읽기는 anon이 아니라 service_role(`createAdminClient`)이다 — 같은 파일의 주의점 참고.

> **정정(2026-12-28)**: products/portfolio/orders/quotes 리소스는 004로 삭제됐다. 폼 API는 이 동적 핸들러가 아니라 전용 라우트 `/api/v1/forms/*`다 → [[project-forms-api]].

## 핵심 파일 구조

```
src/libs/supabase/queries/content-api-configs.ts   ← 쿼리 레이어 (getApiConfigBySlug, queryConfigList, queryConfigDetail 등)
src/app/api/v1/[resource]/route.ts                  ← 목록 엔드포인트 (동적)
src/app/api/v1/[resource]/[identifier]/route.ts     ← 단건 엔드포인트 (동적)
src/components/admin/ApiToggleButton/index.tsx      ← 재사용 토글 버튼 컴포넌트
src/app/(admin)/settings/actions.ts                 ← toggleApiConfigAction Server Action
src/libs/openapi/dynamic-spec.ts                    ← 활성화된 config 기반 OpenAPI 스펙 동적 생성
```

## 삭제된 파일 (동적 라우트로 대체)

- `src/app/api/v1/blog/route.ts`
- `src/app/api/v1/blog/[slug]/route.ts`
- `src/app/api/v1/products/route.ts`
- `src/app/api/v1/products/[id]/route.ts`

## ApiToggleButton 컴포넌트 패턴

- `config: ContentApiConfig | null` — null이면 버튼 자체를 렌더링하지 않음 (DB 행 없어도 안전)
- Optimistic update: `optimistic ?? config.is_enabled`
- 깜빡임 버그 방지: `router.refresh()`는 Promise 반환 안 함 → `useEffect(() => setOptimistic(null), [config?.is_enabled])`으로 서버 데이터 도착 시 해제
- 각 관리 페이지(blog, products, users, orders, quotes, portfolio) 헤더 우측에 배치

## 관리 페이지별 적용 상태

> ⚠️ content_api_configs 테이블이 실제 DB에 미생성 상태 — ApiToggleButton은 config=null일 때 null 렌더링으로 안전하게 처리됨

| 페이지    | resource_slug | 실제 DB 테이블       | is_enabled 기본값 |
|-----------|---------------|---------------------|-----------------|
| blog      | blog          | ✓ news              | true (시드 시)  |
| products  | products      | ✓ products          | true (시드 시)  |
| portfolio | portfolio     | ✓ portfolios        | false           |
| orders    | orders        | ✓ orders            | false           |
| quotes    | quotes        | ✓ quote_submissions | false           |
| users     | users         | ✓ profiles          | false           |

## Settings 페이지에서 제거됨

`ApiConfigSection.tsx`는 삭제됨. REST API 토글은 각 콘텐츠 관리 페이지 헤더에서 직접 제어.

## OpenAPI 동적화

- `src/app/api/openapi.json/route.ts`: `force-dynamic`
- `TYPED_SLUGS` map: `{ blog: registerBlogPaths, products: registerProductPaths }`
- 새 콘텐츠 유형의 OpenAPI 스펙은 generic (`data: object[]`) — 타입 문서화가 필요하면 `xxx.schema.ts` 추가 후 TYPED_SLUGS에 등록
