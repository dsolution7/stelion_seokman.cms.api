---
name: feedback-commit-workflow-agents
description: "커밋/푸시" 요청 시 code-reviewer → 커밋 순서, git-commit-pusher는 Bash가 없어 실제 git 실행은 메인이 직접 해야 함
metadata:
  type: feedback
---

"커밋/푸시" 요청이 오면 code-reviewer 에이전트로 먼저 리뷰해 APPROVED를 받고 커밋한다 (프로젝트 규칙). 단 `git-commit-pusher` 서브에이전트는 `tools`에 Bash가 없어 git을 실행하지 못하고 명령어만 안내했으며, 자체 안전 규칙 때문에 Co-Authored-By 줄도 넣지 않으려 했다.

**Why:** 2026-12-15 세션에서 리뷰 APPROVED 후 git-commit-pusher를 호출했지만 아무것도 커밋되지 않아, 메인이 직접 stage/commit/push(`af91f8d`, main → origin/main)했다. 사용자는 이 처리에 이의를 달지 않았다.

**How to apply:**
- 리뷰 APPROVED 뒤 git-commit-pusher를 부르기보다 메인이 Bash로 직접 `git add <대상 파일만>` → commit → push 한다 (또는 `.claude/agents/git-commit-pusher.md`의 tools에 Bash 추가를 제안).
- 커밋 메시지는 `🔧 chore: 한국어 설명` 스타일 + 시스템이 지정한 Co-Authored-By 줄.
- 이 저장소는 main에 직접 커밋/푸시하는 흐름이며, force push는 하지 않는다.
- 파일에 다른 미커밋 변경이 섞여 있으면 `git diff --cached --stat`로 확인하고 사용자에게 알린다.
- 리뷰가 BLOCKED면 사용자가 "커밋해줘"를 반복해도 그대로 밀어붙이지 않는다. 사유와 선택지(문제 항목만 제외 / 고쳐서 재리뷰 / 그대로 커밋)를 AskUserQuestion으로 묻고, 사용자가 고른 대로 진행한다. 2026-12-18 service.supabase.v2에서 사용자는 "문제 항목만 제외(Recommended)"를 골랐고, 해소된 뒤에는 재리뷰 없이 커밋했다(리뷰어가 나머지는 Minor뿐이라고 했기 때문).
- "변경 파일 모두 커밋"은 내가 만든 변경뿐 아니라 이미 쌓여 있던 무관한 변경(삭제·설정 수정)까지 포함한다. 그 경우 `git status`로 전체를 먼저 확인하고 리뷰어에게 전체 목록을 넘긴다. 리뷰어(code-reviewer)도 Bash가 없어 `git diff`를 못 보므로 변경 목록을 프롬프트에 직접 적어줘야 한다.
- push가 거부되면(원격이 앞섬) force 대신 `git fetch` → `git diff --name-only HEAD...origin/main`으로 겹치는 파일이 없는지 확인한 뒤 `git pull --rebase` → push 한다.

관련: [[project-browser-verification-chrome]], [[project-vercel-skills-advisor]]
