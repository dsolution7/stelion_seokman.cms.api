---
name: yarn 전용 패키지 매니저
description: 이 프로젝트에서 npm 사용 절대 금지, yarn만 사용
type: feedback
originSessionId: 2680e4a0-dbcc-4708-b83b-55da20e96e1b
---
npm 사용 절대 금지. 모든 패키지 설치 및 스크립트 실행은 yarn만 사용한다.

**Why:** 사용자가 명시적으로 요구한 프로젝트 규칙.

**How to apply:** `npm install` → `yarn add`, `npm run <script>` → `yarn <script>`, `npx <pkg>` → `yarn <pkg>` 로 대체. CLAUDE.md에도 명시되어 있음.
