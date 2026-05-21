# Stock Snapshot 구현 계획

## 아키텍처 결정

| 결정 | 선택 | 이유 |
|---|---|---|
| OHLCV 데이터 소스 | **Yahoo Finance v8 차트 API** (`query1.finance.yahoo.com/v8/finance/chart/<code>.KS`, fallback `.KQ`) | 공식 무료 endpoint, 한국 종목 지원, 응답에 종목명·OHLCV가 함께 포함 |
| **종목코드 ↔ 종목명 매핑** | **번들 KRX 종목 마스터 JSON** (`data/krx-listings.json`, KOSPI+KOSDAQ 약 2,800종목) | 한국어 종목명 정확 일치 lookup이 결정적이고 빠름. Yahoo search endpoint는 한국어 검색 품질이 불안정. 변동 빈도가 낮은 데이터(상장·폐지 월 단위)라 번들이 합리적 |
| 입력 파싱 | **trim → `^\d{6}$` 일치하면 코드, 그 외에는 종목명** | spec "입력 판별" 불변 규칙과 1:1 매칭. 클라이언트에서 판별 후 코드로 정규화해 단일 fetch 경로로 통합 |
| 차트 라이브러리 | **lightweight-charts** (TradingView) | 캔들·라인 시리즈 네이티브 지원, ~50KB, React에 mount 단순, MA 5/20/60 overlay 자연스러움 |
| LLM Provider | **Anthropic Claude Sonnet 4.6** (`@anthropic-ai/sdk`) | 한국어 자연어 품질, 짧은 응답 제약(JSON·max_tokens) 안정, `claude-api` 스킬과 정합 |
| Fetch 모드 | **Route Handler 2개** (`/api/stock/[code]`, `/api/stock/[code]/analysis`) | 차트는 빠르게, LLM은 느리게 — 분리하면 클라이언트가 차트 먼저 그리고 분석은 스켈레톤으로 기다리는 spec 시나리오 6을 단순하게 구현 |
| 페이지 컴포넌트 | **Client Component** (`app/page.tsx`) | 입력·상태·휘발성 결과 흐름이 클라이언트 중심. RSC streaming보다 단순 |
| Server-side 데이터 가공 | Route Handler 내부에서 OHLCV → Candle·MA 변환 | 클라이언트 번들 축소 + LLM 호출 시 OHLCV 재요청 없이 캐시(in-memory 짧은 TTL) 가능 |

## 인프라 리소스

| 리소스 | 유형 | 선언 위치 | 생성 Task |
|---|---|---|---|
| `ANTHROPIC_API_KEY` | Env var | `.env.local` (개발) | Task 4 |
| `data/krx-listings.json` | Static asset (build-time bundle) | repo 루트 `data/` | Task 1 |

> Yahoo Finance는 별도 키 불필요. KRX 종목 마스터 JSON은 KRX 정보데이터시스템 또는 공개 미러에서 build-time에 다운로드하거나 수동 갱신. 비공식 사용 정책 변동 위험은 plan 외부 운영 리스크로 기록만 한다.

## 데이터 모델

### StockCode (`types/stock.ts`)
- `string` (정규식 `^\d{6}$`)

### ParsedInput (`types/stock.ts`) — 입력 판별 결과
- discriminated union: `{ kind: 'empty' } | { kind: 'code'; value: StockCode } | { kind: 'name'; value: string }`

### KrxListing (`types/stock.ts`)
- `code: StockCode`
- `name: string` — KRX 등재 종목명 (한글)
- `market: 'KOSPI' | 'KOSDAQ'` — Yahoo 접미사 결정용 (`.KS` / `.KQ`)

### Candle (`types/stock.ts`)
- `date` (ISO `YYYY-MM-DD`)
- `open`, `high`, `low`, `close` (number, KRW)
- `volume` (number)

### StockSnapshot (`types/stock.ts`)
- `code: StockCode`
- `name: string` — 종목명 (Yahoo response `meta.shortName` 또는 `longName`)
- `lastPrice: number`
- `changeAmount: number`, `changePercent: number` — 전일 대비
- `candles: Candle[]` — 최대 30개, 가장 최근이 마지막
- `tradingDays: number` — 실제 가져온 거래일 수

### AnalysisResult (`types/stock.ts`)
- `interpretation: string` — 해석 한 줄
- `risk: string` — 위험 한 줄

## 필요 스킬

| 스킬 | 적용 Task | 용도 |
|---|---|---|
| `shadcn` | Task 1, 2, 4 | Field·Input·Button·Card·Skeleton·Alert·Empty 합성 규칙 |
| `next-best-practices` | Task 2, 4 | Route Handler 작성, Client Component 경계, `searchParams`/`params` async |
| `vercel-react-best-practices` | Task 3, 4 | lightweight-charts mount/unmount, fetch 패턴 |
| `claude-api` | Task 4 | Anthropic SDK·max_tokens·prompt caching |
| `web-design-guidelines` | Task 5 | 접근성·키보드 흐름 최종 점검 |

## 영향 받는 파일

| 파일 경로 | 변경 유형 | 관련 Task |
|---|---|---|
| `types/stock.ts` | New | 1, 2, 4 |
| `config/data-source.ts` | New | 2 |
| `data/krx-listings.json` | New (정적 자산) | 1 |
| `lib/parse-input.ts` (+ `.test.ts`) | New | 1 |
| `lib/krx-listings.ts` (+ `.test.ts`) | New | 1 |
| `lib/ohlcv-source.ts` (+ `.test.ts`) | New | 2 |
| `lib/moving-average.ts` (+ `.test.ts`) | New | 3 |
| `lib/llm-analysis.ts` (+ `.test.ts`) | New | 4 |
| `app/api/stock/[code]/route.ts` | New | 2 |
| `app/api/stock/[code]/analysis/route.ts` | New | 4 |
| `hooks/use-stock-snapshot.ts` (+ `.test.ts`) | New | 2 |
| `hooks/use-stock-analysis.ts` (+ `.test.ts`) | New | 4 |
| `components/stock-snapshot/stock-input.tsx` (+ `.test.tsx`) | New | 1 |
| `components/stock-snapshot/snapshot-card.tsx` (+ `.test.tsx`) | New | 2, 3 |
| `components/stock-snapshot/stock-chart.tsx` (+ `.test.tsx`) | New | 3 |
| `components/stock-snapshot/analysis-section.tsx` (+ `.test.tsx`) | New | 4 |
| `components/stock-snapshot/stock-snapshot-page.tsx` (+ `.test.tsx`) | New | 1, 2, 4 |
| `app/page.tsx` | Modify | 1 |
| `app/layout.tsx` | Modify | 1 (title/description 갱신) |
| `package.json` | Modify | 2 (lightweight-charts), 4 (@anthropic-ai/sdk) |
| `e2e/stock-snapshot.spec.ts` | New | 5 |

## Tasks

### Task 1: 종목코드·종목명 입력 폼 + KRX 종목 마스터 + 입력 판별

- **담당 시나리오**: Scenario 2 (전체), Scenario 1 (입력 부분 — 코드 입력 / 이름 입력 / 공백 trim 3경로 1차 책임), 불변 규칙 "입력 가용성", "입력 판별"
- **크기**: M (7 파일 + 1 정적 자산)
- **의존성**: None
- **참조**:
  - `shadcn` — Field·Input·Button·FieldGroup·FieldDescription·Empty·data-invalid
  - `artifacts/stock-snapshot/wireframe.html` — "첫 진입" 화면, scenario-2 토글
- **구현 대상**:
  - `data/krx-listings.json` (KOSPI+KOSDAQ 종목 마스터. 초기 시드: `data/krx-listings.seed.md`에 출처 메모 + 최소 100종목 샘플 commit, 풀 데이터셋은 별도 PR로 보완 가능)
  - `types/stock.ts` (StockCode 정규식 상수, ParsedInput, KrxListing 타입)
  - `lib/parse-input.ts` (`parseInput(raw)`: trim → 빈 문자열은 `{kind:'empty'}`, `^\d{6}$` 일치는 `{kind:'code'}`, 그 외에는 `{kind:'name'}`)
  - `lib/parse-input.test.ts`
  - `lib/krx-listings.ts` (`resolveByCode(code)`, `resolveByName(name)` — 정적 import한 listings에서 코드 정확 매칭 / 이름 trim + toLowerCase 정확 매칭. Map 빌드는 lazy)
  - `lib/krx-listings.test.ts`
  - `components/stock-snapshot/stock-input.tsx` (controlled Input + 조회 Button. submit 시 `parseInput`으로 분기: empty면 인라인 안내 메시지, code/name이면 부모에 raw 전달. 에러는 `data-invalid` + `aria-invalid` + FieldDescription)
  - `components/stock-snapshot/stock-input.test.tsx`
  - `components/stock-snapshot/stock-snapshot-page.tsx` (페이지 shell. 첫 진입 카드 영역은 shadcn `Empty` 컴포넌트로 "종목코드 또는 종목명을 입력하고 조회를 눌러주세요" placeholder)
  - `app/page.tsx` → `<StockSnapshotPage />` mount
  - `app/layout.tsx` metadata "Stock Snapshot"로 변경
- **수용 기준**:
  - [ ] 입력 필드와 "조회" 버튼이 첫 진입 시 보이고 placeholder는 "예: 005930 또는 삼성전자"이다
  - [ ] 첫 진입 카드 영역에 `Empty` placeholder("종목코드 또는 종목명을 입력하고 조회를 눌러주세요")가 렌더된다
  - [ ] 빈 값 + "조회" → "종목코드 또는 종목명을 입력해주세요" 텍스트가 보인다
  - [ ] 공백만(`   `) + "조회" → 같은 메시지가 보인다
  - [ ] 인라인 안내 메시지가 보이는 동안 카드 영역(`data-testid="stock-card"`)은 DOM에 없다
  - [ ] `parseInput` 단위: `' 005930 '` → `{kind:'code', value:'005930'}`; `' 삼성전자 '` → `{kind:'name', value:'삼성전자'}`; `'12345'` → `{kind:'name', value:'12345'}` (코드 패턴 미일치 → 이름 후보. 매핑은 다음 단계 책임); `''`·`'   '` → `{kind:'empty'}`
  - [ ] `krx-listings` 단위: 시드 데이터의 `삼성전자` `resolveByName` → `005930` / `005930` `resolveByCode` → `{name:'삼성전자', market:'KOSPI'}` / 미등록 `' 존재하지않는종목 '` `resolveByName` → `null` / 대소문자·공백 trim 무시(`'  Samsung Electronics  '` 같은 영문 별칭이 데이터에 있으면 매칭)
- **검증**:
  - `bun run test -- parse-input krx-listings stock-input` — 단위 + 컴포넌트 (Testing Library)
  - `bun run build` — TypeScript·Next 빌드 무에러
  - **Human review**: `data/krx-listings.json` 최소 시드에 `005930 / 삼성전자`, `000660 / SK하이닉스`, `035720 / 카카오` 3종목 이상이 포함되어 wireframe 시나리오 1·8을 e2e로 실행 가능

---

### Task 2: 입력 정규화(이름→코드) + OHLCV fetch + 종목 식별 표시 + 종목 없음·Fetch 실패

- **담당 시나리오**: Scenario 1 (식별 영역 + 종목명·공백 trim 입력 경로), Scenario 3 (전체), Scenario 4 (전체)
- **크기**: M (10 파일)
- **의존성**: Task 1 (parseInput, KRX 매핑, 입력 폼)
- **참조**:
  - `next-best-practices` — Route Handler, async `params`
  - `shadcn` — Card·CardHeader·CardContent·Empty·Alert·Skeleton
  - Yahoo Finance v8 chart API: `https://query1.finance.yahoo.com/v8/finance/chart/<symbol>?range=2mo&interval=1d`
- **구현 대상**:
  - `types/stock.ts` (Candle, StockSnapshot 추가)
  - `config/data-source.ts` (Yahoo base URL, 시간 초과 5s. 시장 → 접미사 매핑 `KOSPI→.KS` / `KOSDAQ→.KQ`은 KrxListing.market 기반으로 결정적)
  - `services/resolve-stock.ts` (`resolveStock(rawInput): { ok: true, code, listing } | { ok: false, reason: 'empty' | 'not_found' }`. 내부에서 `parseInput` + `krx-listings` 호출 — 종목명 입력도 코드로 정규화해 다운스트림은 코드만 다룸)
  - `services/resolve-stock.test.ts`
  - `lib/ohlcv-source.ts` (`fetchSnapshot(listing)`: listing.market로 Yahoo 심볼 결정 → 호출 + 응답 매핑 + 최대 30개 절단 + `tradingDays` 계산. 결과 `{ ok: true, data } | { ok: false, reason: 'not_found' | 'fetch_failed' }`. 카드 표시용 종목명은 KRX 우선)
  - `lib/ohlcv-source.test.ts` (`vi.spyOn(global, 'fetch')`로 Yahoo 응답 mock)
  - `app/api/stock/[code]/route.ts` (GET; `params.code` async, 400 invalid format, 404 not_found(KRX 미등재 또는 Yahoo 미상장), 502 fetch_failed)
  - `hooks/use-stock-snapshot.ts` (입력 raw를 받아 `resolveStock` → 코드 정규화 → fetch. `{ status, data, error, refetch, resolvedCode, resolvedName }`)
  - `hooks/use-stock-snapshot.test.ts`
  - `components/stock-snapshot/snapshot-card.tsx` (식별 영역만 렌더, 차트·분석은 다음 Task에서 합성)
  - `components/stock-snapshot/snapshot-card.test.tsx`
  - `stock-snapshot-page.tsx` 확장 (입력 raw → useStockSnapshot 트리거 → 결과 분기. 미존재 상태에서 입력 값 유지)
  - `package.json`에 `lightweight-charts` 추가 (Task 3에서 사용. 의존성 묶음으로 여기서 설치)
- **수용 기준**:
  - [ ] `005930`(코드) 조회 → 카드 상단에 "삼성전자" 텍스트가 나타난다
  - [ ] `삼성전자`(종목명) 조회 → 동일한 카드(종목명 "삼성전자", 종목코드 `005930`)가 나타난다
  - [ ] `  삼성전자  `(공백 trim) 조회 → 동일한 카드가 나타난다
  - [ ] 카드 상단에 현재가와 등락률(예: `+1.23%`) 형식이 표시된다
  - [ ] `999999` 조회 → "해당 종목을 찾을 수 없어요" 텍스트가 나타나고 입력 필드 값이 `999999`로 유지된다
  - [ ] `존재하지않는종목`(KRX 미등재 종목명) 조회 → 같은 메시지가 나타나고 입력 필드 값이 유지된다
  - [ ] `12345`(5자리 — 코드 패턴 미일치 + KRX 종목명 미등재) 조회 → 같은 메시지
  - [ ] 미존재 결과 시 차트 컨테이너(`data-testid="stock-chart"`)와 분석 섹션(`data-testid="analysis-section"`)이 DOM에 없다
  - [ ] Yahoo 응답 실패 mock(`005930` KRX 매핑 성공 + Yahoo 5xx) → "데이터를 가져올 수 없어요" + "다시 시도" 버튼이 표시된다
  - [ ] Yahoo 응답 실패 상태에서도 입력 필드(`data-testid="stock-input"`)가 DOM에 존재하고 포커스 가능하다 (불변 규칙 "입력 가용성")
  - [ ] "다시 시도" 클릭 → 동일 종목으로 재조회가 트리거된다 (mock 호출 횟수 증가로 검증)
  - [ ] `ohlcv-source.test.ts`: Yahoo `range=2mo&interval=1d` 응답에 토·일 날짜가 포함되지 않은 fixture로, 캔들 배열이 거래일만으로 구성됨을 단언 (불변 규칙 "휴장일·주말")
  - [ ] `resolve-stock.test.ts`: 코드 경로(`'005930'` → 그대로) / 이름 경로(`'삼성전자'` → `005930`로 정규화) / 빈 입력(`''` → reason `empty`) / 미등재(`'없는종목'` → reason `not_found`) 4갈래 단언
- **검증**:
  - `bun run test -- resolve-stock ohlcv-source use-stock-snapshot snapshot-card stock-snapshot-page` — 단위 + hook(`renderHook`) + 컴포넌트
  - `bun run build`

---

### Checkpoint: Tasks 1-2 이후

- [ ] `bun run test` 전체 통과
- [ ] `bun run build` 무에러
- [ ] **end-to-end 동작**: 개발 서버에서 `005930` 조회 → "삼성전자" + 가격이 카드에 표시되고, `999999` 조회 → 안내 메시지로 전환됨이 수동 확인됨

---

### Task 3: 캔들 + 이평선(5/20/60) 차트 + 데이터 부족 처리

- **담당 시나리오**: Scenario 1 (차트 부분), Scenario 5 (전체)
- **크기**: M (5 파일)
- **의존성**: Task 2 (StockSnapshot 데이터, snapshot-card)
- **참조**:
  - `vercel-react-best-practices` — useEffect cleanup, ref 기반 라이브러리 mount
  - lightweight-charts: `createChart`, `addCandlestickSeries`, `addLineSeries`
- **구현 대상**:
  - `lib/moving-average.ts` (`movingAverage(candles, window)`: window 미만은 null, 정상 구간만 number — `LineData[]`로 변환)
  - `lib/moving-average.test.ts`
  - `components/stock-snapshot/stock-chart.tsx` ("use client", ref + useEffect로 lightweight-charts 인스턴스 lifecycle, candles props로부터 candlestick + 3개 line series 구성. ResizeObserver로 컨테이너 폭에 맞춤)
  - `components/stock-snapshot/stock-chart.test.tsx` (`createChart` mock으로 호출 인자 검증 — 캔들 길이, 라인 개수, 라인별 데이터 길이)
  - `snapshot-card.tsx` 확장 (StockChart 마운트, `tradingDays < 30`이면 "최근 N거래일 데이터 기준" 안내 표시)
  - `snapshot-card.test.tsx` 보강
- **수용 기준**:
  - [ ] `005930` 조회 → mock 응답에 캔들 30개 포함 시 chart series가 캔들 30개로 set된다 (mock 검증)
  - [ ] 이평선 3개(window 5/20/60)가 각각 별도 LineSeries로 add된다
  - [ ] 캔들 15개 응답 → 캔들 15개로 set되고 "최근 15거래일 데이터 기준" 텍스트가 카드에 보인다
  - [ ] 캔들 15개 응답 → MA20·MA60 LineSeries 데이터가 모두 null로 처리되어 가시 점이 없다 (MA5 라인은 6번째 캔들부터 점 존재)
- **검증**:
  - `bun run test -- moving-average stock-chart snapshot-card`
  - `bun run build`

---

### Task 4: LLM 해석/위험 한 줄 + 스켈레톤 + LLM 실패 재시도

- **담당 시나리오**: Scenario 1 (분석 부분), Scenario 5 (분석 표시 부분), Scenario 6 (전체), Scenario 7 (전체), 불변 규칙 "명시적 매수·매도 권유 금지", "카드 레이아웃 수직 순서"
- **크기**: M (6 파일)
- **의존성**: Task 2 (Route Handler 패턴), Task 3 (차트 + 카드 layout 위에 합쳐짐)
- **참조**:
  - `claude-api` — `@anthropic-ai/sdk`, `claude-sonnet-4-6`, `max_tokens`, system prompt
  - `shadcn` — Skeleton, Alert, Button(재시도)
- **구현 대상**:
  - `lib/llm-analysis.ts` (`generateAnalysis(snapshot)`: Anthropic SDK 호출, 시스템 프롬프트에 "사세요/파세요/매수/매도 등 명령형 권유 표현 금지", JSON 응답 강제 `{interpretation, risk}`, max_tokens ~200)
  - `lib/llm-analysis.test.ts` (Anthropic SDK mock — 호출 인자에 금지 표현 가이드가 포함되는지, 응답 파싱이 안전한지)
  - `app/api/stock/[code]/analysis/route.ts` (GET; 내부에서 OHLCV 재fetch → LLM 호출 → 502 on fail)
  - `package.json`에 `@anthropic-ai/sdk` 추가, `.env.local` 안내 주석을 `config/data-source.ts`에 (또는 별도 README 변경 없이 plan 참조)
  - `hooks/use-stock-analysis.ts` (snapshot 도착 후 자동 트리거 + `refetch`)
  - `hooks/use-stock-analysis.test.ts`
  - `components/stock-snapshot/analysis-section.tsx` (`status`별 분기: loading→Skeleton 2줄, success→해석/위험, error→"해석을 불러올 수 없어요" + 재시도 Button)
  - `components/stock-snapshot/analysis-section.test.tsx`
  - `snapshot-card.tsx` 확장 — 차트 아래에 `<AnalysisSection />` 합성, divider 유지
- **수용 기준**:
  - [ ] 차트가 렌더된 시점(snapshot loaded, analysis pending)에 해석/위험 자리에 Skeleton 2개가 보인다
  - [ ] analysis mock 성공 응답 → Skeleton이 사라지고 `interpretation` + `risk` 한 줄씩 표시된다
  - [ ] 캔들 15개(데이터 부족) snapshot + analysis 성공 응답 → 동일하게 해석 한 줄·위험 한 줄이 정상 표시된다 (Scenario 5 마지막 성공 기준)
  - [ ] snapshot-card DOM에서 차트 컨테이너(`[data-testid="stock-chart"]`) 노드의 `compareDocumentPosition`이 분석 섹션(`[data-testid="analysis-section"]`)보다 앞에 위치한다 (불변 규칙 "분석내용은 항상 차트 아래")
  - [ ] analysis mock 실패 응답 → 차트는 계속 보이고 분석 자리에 "해석을 불러올 수 없어요" + "다시 시도" 버튼이 표시된다
  - [ ] "다시 시도" 클릭 → analysis fetch만 다시 호출되고 OHLCV fetch는 호출되지 않는다 (mock 호출 횟수 검증)
  - [ ] llm-analysis 단위 테스트: 시스템 프롬프트 문자열에 "매수", "매도", "사세요", "파세요" 금지 지시가 포함된다 (정적 단언)
- **검증**:
  - `bun run test -- llm-analysis use-stock-analysis analysis-section snapshot-card`
  - `bun run build`

---

### Task 5: 재검색 시나리오 + E2E 통합 + 응답 속도 점검

- **담당 시나리오**: Scenario 8 (전체), 불변 규칙 "응답 속도 P95 5초", "휘발성"
- **크기**: S (2 파일)
- **의존성**: Task 4 (전체 흐름 완성)
- **참조**:
  - `web-design-guidelines` — 키보드 흐름, focus 관리
  - Playwright docs — `webServer`(이미 설정), 네트워크 mock 또는 실 API
- **구현 대상**:
  - `stock-snapshot-page.tsx` 검토 — 새 조회 시 기존 snapshot·analysis 상태가 reset되는지 확인 (Task 2 hook 의존), 필요 시 key prop으로 카드 강제 unmount
  - `e2e/stock-snapshot.spec.ts` — Playwright. Yahoo·Anthropic은 `page.route()`로 가로채 fixture 응답 주입
- **수용 기준**:
  - [ ] `005930` 카드 표시 상태에서 `000660` 입력 → "조회" → 종목명이 "SK하이닉스"로, 가격·차트·분석이 새 fixture로 갱신된다
  - [ ] `삼성전자` 카드 표시 상태에서 `SK하이닉스`(종목명) 입력 → "조회" → 같은 갱신이 일어난다 (코드↔이름 혼합 재검색)
  - [ ] 이전 카드의 종목명/차트/분석 텍스트가 DOM에서 제거된다
  - [ ] 페이지 새로고침 → 입력 필드가 빈 값, 카드 영역 placeholder 상태로 돌아간다
  - [ ] E2E 시나리오 1(코드+이름)·2·3·8(코드+이름)을 한 spec 파일에서 순차 실행하고 모두 통과한다
  - [ ] 응답 속도: fixture mock 환경에서 "조회" 클릭 → 카드 4영역(종목·차트·해석·위험) 모두 렌더 완료까지 5초 이내 (Playwright `expect.poll` + 타임스탬프)
- **검증**:
  - `bun run test:e2e -- stock-snapshot`
  - `bun run build`
  - **Human review**: 실 API(Yahoo + Anthropic) 환경에서 `005930`, `000660`, `999999`를 차례로 입력해 wireframe과 동일한 시각·흐름이 재현되는지 확인. 증거 스크린샷 4장(첫 진입 / Happy / 종목 없음 / 재검색)을 `artifacts/stock-snapshot/evidence/task-5/`에 저장

---

### Checkpoint: Tasks 3-5 이후 (최종)

- [ ] `bun run test` 전체 통과
- [ ] `bun run test:e2e` 전체 통과
- [ ] `bun run build` 무에러
- [ ] **end-to-end 동작**: 실 API 기준 happy path(`005930`) + 모든 에러 경로(`12345`, `999999`, 네트워크 차단 시 Yahoo 실패)가 wireframe과 일치
- [ ] Human review evidence가 `artifacts/stock-snapshot/evidence/`에 누적되어 있음

## 미결정 항목

- **KRX 종목 마스터 풀 데이터셋 출처** — Task 1은 최소 시드(약 100종목)로 시작하고, 풀 데이터셋(KOSPI+KOSDAQ 약 2,800종목)은 후속 PR에서 보완. 출처 후보: KRX 정보데이터시스템(공식, 가공 필요) / 공개 미러 GitHub repo / pykrx(Python) 기반 build-time 스크립트. Task 1 Human review 단계에서 결정한다
- **종목명 동음이의·복수 매칭** — spec에서 정확 일치 단일 결과만 허용으로 합의됨. 같은 이름이 KRX에 둘 이상 존재할 가능성(예: 이름이 같은 우선주·보통주)은 시드 데이터 검증 단계에서 확인하고, 충돌 발견 시 spec/처리 정책을 v2로 미룸
- **종목 이름의 영문/별칭 매칭** — 시드 시점에는 한글 정식 종목명만 수용. 영문(`Samsung Electronics`)이나 줄임말 매칭은 v2에서 별도 명시 후 도입
- **OHLCV 응답 캐싱 TTL** — Route Handler가 `revalidate` 또는 in-memory cache를 두면 LLM endpoint의 OHLCV 재fetch가 줄어든다. MVP에서는 캐시 없이 단순 재fetch로 시작하고, P95 5초 미달성 시 Task 5 회고에서 도입 여부 결정한다
