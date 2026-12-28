---
name: project-vercel-skills-advisor
description: "vercel-labs/agent-skills 3종 + vercel-skills-advisor 에이전트를 stelion_seokman.cms.api와 service.supabase.v2에 적용한 배경, claude-sandbox.conf 경로 규칙, 남은 후속 작업"
metadata:
  node_type: memory
  type: project
  originSessionId: 4f397b75-f913-4273-a87c-1f1bb527defc
  modified: 2026-12-18T08:19:34.152Z
---

2026-12-18에 `vercel-labs/agent-skills` 중 react-best-practices, web-design-guidelines, composition-patterns 3종과 이를 상황별로 고르는 서브에이전트 `vercel-skills-advisor`를 두 저장소에 적용했다.
- 원본 statkit.cms.api(이 저장소로 복사됨): 커밋 `ea6bae3`(스킬+에이전트), `8ee0234`·`1dd21bd`(sandbox conf)
- service.supabase.v2(모노레포 frontend/admin, 원격 GospelFix/service.supabase.v2): 커밋 `8942920`

**Why:**
- 설치는 공식 `npx skills add` 대신 저장소를 scratchpad에 `git clone` 후 필요한 스킬 폴더만 `.claude/skills/`로 복사했다. 사용자가 "npm 금지" 규칙 때문에 이 방식을 골랐다(yarn 1.22.22라 `yarn dlx`도 없음). [[feedback-yarn-only]]
- 에이전트 본문은 저장소별로 다르게 썼다. stelion_seokman(원본 statkit)은 queries/ 규칙·isMock·react-query, supabase.v2는 GFix Craft 사다리·frontend(Recoil, Tailwind v3)/admin(react-query, Tailwind 없음) 구분. 두 곳 모두 Next 14 + React 18이라 React 19 전용 규칙과 SWR 권고는 "적용 불가" 처리한다.
- 스킬은 도입 시점 스냅샷이다. 업스트림이 갱신돼도 자동 반영되지 않는다.

**claude-sandbox.conf 규칙(두 저장소 공통 구성):**
- `/tmp` 대신 `/private/tmp/claude-501`을 허용한다(macOS에서 /tmp는 심볼릭 링크, 샌드박스는 실제 경로로 비교).
- 프로젝트 루트는 디스크 실제 표기 `GOSPELFIX`, 세션 폴더(`~/.claude/projects/...`)는 원본 statkit만 `GospelFix`로 굳어 있고, 이 저장소는 `GOSPELFIX`(2026-12-28 확인)다. supabase.v2는 세션 폴더가 아직 없어 `GOSPELFIX`로 적었는데 미검증이다. 샌드박스 안에서 쓰기가 막히면 대소문자부터 의심한다.
- yarn 캐시는 `~/Library/Caches/Yarn`, npm/npx는 `~/.npm`. `/private/var/folders`·`~/.yarn`은 실제로 막힐 때만 추가한다.
- 샌드박스를 실제로 켠 상태에서의 동작은 한 번도 시험하지 못했다.

**How to apply / ⚠️ 후속 조치 필요:**
- service.supabase.v2: frontend에 `yarn.lock`(원격에서 추가됨)과 `package-lock.json`이 공존하고 admin은 락파일이 없다. npm 락파일을 지우고 admin에 `yarn.lock`을 만드는 정리가 남았다(사용자가 "락파일 삭제 제외"를 골라 이번엔 보류).
- service.supabase.v2의 `CLAUDE.md:36-37`·`.claude/GOSPELFIX.md:36`이 삭제된 `/gfix-*` 커맨드를 안내하고, README에 `npm` 명령이 남아 있고, `router.md` 에이전트 목록에 새 에이전트가 빠져 있다. settings.json의 hooks 제거 후 `.env` 읽기 가드가 줄었는지도 미확인이다. 체크인 문서라 이 스킬이 직접 고치지 않고 갱신을 제안만 한다.
- stelion_seokman.cms.api 에이전트에 SWR→react-query 번역 지침 한 줄을 추가하자는 리뷰 Minor가 남아 있다.

관련: [[feedback-commit-workflow-agents]]
