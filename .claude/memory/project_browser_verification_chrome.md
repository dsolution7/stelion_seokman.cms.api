---
name: project-browser-verification-chrome
description: 브라우저 검증 도구를 Playwright MCP에서 Claude in Chrome(사용자의 기존 크롬)으로 교체한 결정과 남은 후속 정리 (2026-12-15)
metadata:
  node_type: memory
  type: project
  originSessionId: 115fc840-48c7-48f7-a68e-0b89290cc142
  modified: 2026-12-15T03:12:07.376Z
---

2026-12-15에 `.mcp.json`의 playwright 서버를 삭제하고, 기능·UI 수정 후 검증은 사용자가 평소 쓰는 크롬 브라우저(`mcp__claude-in-chrome__*`)로 하도록 서브에이전트 문서를 바꿨다 (커밋 `af91f8d`).

**Why:** 사용자가 별도 Playwright 브라우저 대신 자기 크롬(기존 로그인·확장 환경)에서 직접 보며 검증하길 원함.

**How to apply:**
- 검증 절차는 `.claude/agents/nextjs-supabase-expert.md`의 "브라우저 검증" 섹션이 기준. 이 에이전트는 `tools`를 명시 나열하는 방식이라 새 브라우저 도구가 필요하면 frontmatter에도 추가해야 하고, Bash 권한이 없어 `yarn dev`는 사용자에게 요청한다.
- Playwright를 다시 제안하거나 테스트 시나리오에 Playwright를 쓰지 말 것.
- ⚠️ 후속 조치 필요: `docs/ROADMAP.md`에 "Playwright MCP/테스트" 문구(74~141행 부근)와 Recoil 서술이 아직 남아 있음. 사용자에게 정리 여부를 다시 물어볼 것.
- 미반영 Minor: `.mcp.json` shrimp `DATA_DIR`의 `GospelFix`/`GOSPELFIX` 대소문자 불일치, `javascript_tool`로 쿠키·토큰을 읽지 말라는 주의 문구 없음.

관련: [[project_serena_mcp_setup]], [[project_context]]
