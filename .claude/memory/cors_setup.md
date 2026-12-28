---
name: CORS 설정 패턴
description: Next.js App Router에서 외부 도메인 허용을 위한 CORS 구현 위치 및 핵심 규칙
type: project
originSessionId: d445f316-3f9e-4275-94aa-91f7df9e4236
---
## 구현 위치

| 역할 | 파일 |
|---|---|
| Preflight(OPTIONS) 처리 + 실제 요청 CORS 헤더 주입 | `src/middleware.ts` |
| 개발 전용 진단 엔드포인트 보호 | `src/app/api/debug-env/route.ts` |

## 허용 도메인 관리

`src/middleware.ts` 상단의 `ALLOWED_ORIGINS` Set이 단일 진실 공급원.
환경변수 `CORS_ALLOWED_ORIGINS`(콤마 구분 문자열)로 주입하며, 없으면 `http://localhost:3001`만 fallback.

```
# .env.local 또는 배포 환경변수
CORS_ALLOWED_ORIGINS=https://yourfrontend.com,https://admin.yourfrontend.com
```

## 핵심 구현 규칙

1. **OPTIONS는 API 경로만 처리** — `isPublicApiPath()` 체크 없이 최상단에 두면 어드민 경로 Preflight도 허용하게 됨. 반드시 경로 필터 후 처리.
2. **next.config.mjs headers()는 사용 안 함** — 정적 문자열만 지원해 다중 도메인 불가. 모든 CORS 로직은 middleware에만.
3. **Authorization 헤더 미허용** — 인증은 `X-API-Key`만 사용하므로 `Access-Control-Allow-Headers`에 `Authorization` 포함하지 않음.
4. **Vary: Origin 필수** — CDN/프록시가 Origin별로 캐시 분리하도록. Preflight + 실제 응답 모두에 첨부.
5. **Max-Age 환경별 분기** — 개발 시 `0`, 프로덕션 시 `86400`. 개발 중 캐시로 인한 CORS 디버깅 오류 방지.
6. **debug-env 라우트** — `NODE_ENV !== 'development'`이면 404 반환. 실서비스에서 환경변수 노출 방지.

## 동작 흐름

```
브라우저 → OPTIONS /api/v1/* 
  → middleware: isPublicApiPath? → getCorsOrigin? → 204 반환
브라우저 → GET /api/v1/*
  → middleware: CORS 헤더 주입 → route 핸들러 → validateApiKey
```

**Why:** 외부 클라이언트(프론트엔드 등)와 통신하기 위해 CORS 설정을 추가함. 화이트리스트 방식으로 보안 유지.
**How to apply:** 허용 도메인 추가/제거 시 환경변수 `CORS_ALLOWED_ORIGINS`만 수정. 코드 변경 불필요.
