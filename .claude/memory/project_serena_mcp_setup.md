---
name: serena-mcp-setup
description: Serena MCP 서버를 .mcp.json에 project 스코프로 등록한 배경과 설정 결정 이유
metadata: 
  node_type: memory
  type: project
  originSessionId: aee0c7e7-b6f5-440e-93e2-f0030062cb2d
  modified: 2026-09-17T02:28:28.627Z
---

`serena`(코드베이스 이해용 MCP 서버, https://github.com/oraios/serena)를 2026-09-16에 `.mcp.json`(project 스코프, git 공유)에 등록했다. 실행 방식은 `uvx --from git+https://github.com/oraios/serena serena start-mcp-server --context ide-assistant --project-from-cwd`.

## 설정 결정 사항

- **`--project-from-cwd` 사용, 절대경로 하드코딩 안 함**: 처음엔 사용자가 준 예시 명령(`--project $(pwd)`)대로 등록했으나, 이 값이 `.mcp.json`에 그대로 박히면 git으로 공유될 때 다른 팀원 로컬 경로와 맞지 않는다. Serena CLI가 정확히 "Claude Code 같은 CLI 에이전트"를 위해 제공하는 `--project-from-cwd` 플래그(실행 시점 cwd에서 가장 가까운 `.git` 자동 탐지)로 교체해 이식성을 확보했다.
- **local 스코프 중복 등록 제거**: 최초엔 `-s local`(`~/.claude.json`, 나만)로 등록했다가 이후 project 스코프로도 추가했는데, `claude mcp list`가 "Conflicting scopes" 진단을 띄웠다(OAuth 토큰이 엔드포인트별로 저장되어 인증이 꼬일 수 있다는 경고). project 스코프 하나만 남기고 local 등록은 삭제해 해소함.
- **실행 파일명 변경 이력**: 사용자가 원래 준 명령은 `serena-mcp-server`라는 진입점을 썼지만 현재 Serena 패키지엔 존재하지 않고 `serena start-mcp-server` 서브커맨드로 바뀌어 있었다. 이 프로젝트의 명령을 그대로 재사용할 때는 최신 `serena --help`로 서브커맨드명을 재확인할 것.

## 환경 의존성

- Serena 실행에는 `uv`/`uvx`(Astral의 Python 패키지 매니저)가 로컬에 설치되어 있어야 한다. 이 프로젝트엔 원래 없어서 Homebrew(`brew install uv`)로 새로 설치했다.
- 이는 Next.js 앱 자체의 패키지 관리와는 무관하다. [[feedback_yarn_only]]의 "npm 금지, yarn만 사용" 규칙은 이 프로젝트의 JS/TS 의존성에 대한 것이고, `uv`/`uvx`는 별도의 Python 기반 MCP 툴링 실행기이므로 서로 충돌하지 않는다.

**Why:** 팀원 모두가 Serena MCP를 코드 탐색/이해 용도로 쓸 수 있게 하려는 목적. 등록 자체는 git으로 공유되지만, 각 팀원 로컬에 `uv`가 없으면 연결이 실패하니 온보딩 시 안내가 필요할 수 있음.

**How to apply:** `.mcp.json`의 MCP 서버 목록을 다시 손볼 일이 있으면 이 결정 배경(이식성, 스코프 충돌, 서브커맨드명 변경 이력)을 참고할 것. 새 팀원이 "serena 연결 안 됨" 문제를 겪으면 `uv`/`uvx` 설치 여부부터 확인.

**2026-09-17 온보딩 완료:** `mcp__serena__onboarding`을 실행해 `.serena/memories/`에 `core`/`tech_stack`/`suggested_commands`/`conventions`/`task_completion`/`architecture`/`known_drift` 7개 메모리를 작성함. 이 과정에서 `.claude/memory/`의 Recoil 관련 서술이 stale하다는 점을 재확인·구체화했다 — 자세한 내용은 [[project_recoil_removed]] 참고. Serena 메모리는 프로젝트 루트에서 `serena memories check`로 참조 무결성을 검증했다(문제 없음).
