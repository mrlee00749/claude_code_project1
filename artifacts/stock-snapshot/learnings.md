# Stock Snapshot — Learnings

이 feature 구현 중 내린 판단·우회·발견을 누적한다. `applied: rule`은 즉시 원칙으로 승격, `applied: not-yet`은 약한 신호로 `/compound` 회고 대상.

---

## Task 실행 순서

순서 1 → 2 → 3 → 4 → 5. plan.md의 의존성(`Task N (이유)`)을 그대로 따른다. 재정렬 필요 없음.

근거:
- Task 1은 의존성 None — 입력 파싱·KRX lookup의 기반
- Task 2는 Task 1의 `parseInput`+`krx-listings` 위에서 OHLCV fetch
- Task 3은 Task 2의 snapshot-card에 차트 합성
- Task 4는 Task 3의 차트 위에 분석 섹션 합성
- Task 5는 Task 4까지 완성된 후 E2E

자명하므로 별도 기록 없음.
