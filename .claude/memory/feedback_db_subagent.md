---
name: DB/SQL 작업은 supabase-db-architect 서브에이전트 위임
description: 데이터베이스 설계·SQL 쿼리·스키마·RLS·마이그레이션 관련 모든 작업은 반드시 supabase-db-architect 서브에이전트를 호출하여 처리한다
type: feedback
originSessionId: 99b10be6-3c7d-44b2-a7e1-949699fac39c
---
데이터베이스·SQL 관련 작업은 직접 처리하지 않고 반드시 `supabase-db-architect` 서브에이전트에 위임한다.

**Why:** 사용자가 명시적으로 요구. DB/SQL 전문 서브에이전트가 별도로 존재하므로 메인 컨텍스트에서 직접 처리하지 않는다.

**How to apply:** 아래 항목이 포함된 요청이 오면 즉시 `supabase-db-architect` Agent를 호출한다:
- 테이블 스키마 설계·수정
- SQL 쿼리 작성·최적화
- RLS 정책 설계·수정
- 마이그레이션 파일 작성
- 인덱스 전략
- 트리거·함수 작성
- `supabase/backups/` 파일 분석
- EXPLAIN ANALYZE 등 쿼리 플랜 분석
