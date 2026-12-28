---
name: feedback_verify_dependency_versions
description: 패키지 버전/유지보수 상태에 대한 주장은 기억이나 직관이 아니라 npm 레지스트리와 GitHub archived 플래그로 직접 검증한다
metadata: 
  node_type: memory
  type: feedback
  originSessionId: 8ac3ca28-6ead-4332-adf7-7ba1b7359db4
  modified: 2026-08-31T08:03:57.473Z
---

패키지 버전이 "존재하지 않는 것 같다", "너무 낮다/높다", "유지보수가 중단된 것 같다"는 판단은 절대 학습된 지식이나 직관에 의존하지 말고 `npm view <pkg> dist-tags`(현재 latest), `npm view <pkg> time`(버전별 실제 배포 시각), GitHub 저장소의 `archived` 플래그로 직접 조회해서 확인한다.

**Why:** stelion_seokman.cms.api 세션(2026-08-31)에서 외부 리뷰어가 `lucide-react@^1.25.0`, `shadcn@^4.13.1`을 "존재하지 않거나 오래된 버전"이라고 지적했으나, 실제 npm 레지스트리 조회 결과 둘 다 그 시점 latest 버전과 정확히 일치했다 — 리뷰어의 지식이 컷오프 이후 실제로 나온 메이저 버전(lucide-react 1.x, shadcn CLI 4.x)을 반영하지 못한 것이었다. 반대로 `recoil`은 "그냥 배포가 뜸하다" 정도로 보일 수 있었지만, `npm view recoil time.modified`(2024-02-12)만 보면 실제보다 최근처럼 착시가 생겼다 — 이 필드는 메타데이터 갱신 시각이라 배포가 아니어도 바뀐다. 버전별 `time` 객체를 보면 마지막 실제 배포는 2023-03-01이었고, GitHub API로 저장소를 조회하니 `archived: true`로 Meta가 공식 종료를 선언한 상태였다. 이게 훨씬 더 강하고 신뢰할 수 있는 "폐기됨" 신호였다.

**How to apply:** 사용자나 외부 리뷰가 의존성 버전·유지보수 상태를 주장하면, 코드를 고치기 전에 먼저 `npm view` + (필요시) GitHub API로 사실관계부터 확인하고 그 결과로 반박하거나 확증한다. 특히 세션의 `currentDate`가 모델 지식 컷오프보다 한참 뒤인 경우, "이 버전은 낯설다"는 감각 자체가 신뢰할 수 없다는 점을 항상 전제할 것. 이 원칙을 적용해 recoil→react-query 마이그레이션을 진행한 사례는 [[project_recoil_removed]] 참고.
