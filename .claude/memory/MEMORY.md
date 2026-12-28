# MEMORY.md

- [yarn 전용 패키지 매니저](feedback_yarn_only.md) — npm 사용 절대 금지, yarn만 사용
- [stelion_seokman.cms.api 프로젝트 컨텍스트](project_context.md) — 핵심 규칙, isMock 패턴, Recoil 번들링 함정, 상세 문서 위치
- [동적 REST API 토글 시스템](project_dynamic_api.md) — content_api_configs 기반 동적 라우트, ApiToggleButton 패턴, 관리 페이지별 적용 상태
- [Supabase 스키마 요약](supabase_schema.md) — 테이블↔resource_slug 매핑, 드리프트·role 기본값·RLS 주의점, /api/v1은 실제로 service_role 읽기, posts 쿼리가 삭제된 테이블 조회
- [DB/SQL 작업은 supabase-db-architect 서브에이전트 위임](feedback_db_subagent.md) — 스키마·쿼리·RLS·마이그레이션 등 모든 DB 작업은 해당 서브에이전트 호출 필수
- [CORS 설정 패턴](cors_setup.md) — middleware.ts 단일 관리, CORS_ALLOWED_ORIGINS 환경변수, OPTIONS 경로 필터 등 핵심 규칙
- [recoil 제거, react-query로 인증 상태 이전](project_recoil_removed.md) — 2026-08-31 완료, useAuth/useUser 내부구현 변경, CLAUDE.md·architecture.md·conversation-insights.md 갱신 필요
- [의존성 버전 주장은 npm/GitHub로 직접 검증](feedback_verify_dependency_versions.md) — 기억/직관 금지, dist-tags·time·archived 플래그로 확인
- [Serena MCP 설정 배경](project_serena_mcp_setup.md) — .mcp.json project 스코프, --project-from-cwd로 이식성 확보, uv/uvx 필요, 2026-09-17 온보딩 완료(.serena/memories/ 7개)
- [브라우저 검증은 Claude in Chrome](project_browser_verification_chrome.md) — 2026-12-15 Playwright MCP 제거, ROADMAP.md 후속 정리 남음
- [커밋 워크플로우와 서브에이전트 한계](feedback_commit_workflow_agents.md) — code-reviewer 후 커밋, BLOCKED면 사용자에게 선택지 질문, push 거부 시 겹침 확인 후 pull --rebase, git-commit-pusher는 Bash 없어 메인이 직접 실행
- [Vercel 스킬 3종·vercel-skills-advisor 적용](project_vercel_skills_advisor.md) — 2026-12-18 두 저장소 적용, git clone 방식, sandbox conf 경로 규칙, 락파일·문서 후속 작업
- [statkit 복사본의 미결정 사항](project_statkit_fork_followups.md) — 공유 Supabase·statkit_ 접두사는 의도적 유지(사용자 결정 대기, 003 실행의 선행 조건), 이름 잔재는 정리 완료
- [사용자: GOSPELFIX 다중 CMS 운영](user_gospelfix_dev.md) — 기존 프로젝트를 복사해 새 프로젝트 시작, .claude도 함께 이식, 한국어
- [003 폼 빌더 마이그레이션 상태](project_003_forms_migration.md) — 2026-12-28 사용자가 멱등 버전 실행. RPC service_role 전용(anon grant 함정), 검증 3종·첫 admin 승격 미확인
- [명백한 후속 수정은 바로, 변경 주장은 확인 후](feedback_act_on_obvious_fixes.md) — 제안만 하고 멈추지 말 것, 알림 일부만 보고 삭제됐다고 말하지 말 것
- [폼 빌더 API와 /responses 메뉴](project_forms_api.md) — 단일 고정 클라이언트, STELION_OWNER_ID·X-API-Key 하나, 조회 전용 화면, 미커밋 변경·후속 과제, CLAUDE.md 갱신 필요
