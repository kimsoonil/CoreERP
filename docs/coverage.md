# Java·React 커버리지 측정과 보강

## Owner-only deployment preparation (2026-11-29)

Java 62 tests passed with a fresh disposable PostgreSQL 18.7 database. JaCoCo line coverage: 86.96% (567/652); branch: 79.09% (174/220). React source is unchanged. [Raw counters](evidence/coverage-owner.json). Remote deployment and paid resources are pending cost approval. Earlier benchmark results refer to their recorded code versions.

## 최신 재검증 — p50·쓰기 추가 분석

2026-11-29, 빈 일회용 PostgreSQL 18.7에서 Java 21 `clean verify`로 **57개**가 통과했습니다. Java 라인 **85.65%(549/641)**·분기 **78.00%(156/200)**입니다. 단일 매출 SQL과 기존 세 SQL의 결과 동등성, KST·일/월·취소·큰 금액·상위 100개 동률, 집계 버전 중복 갱신 방지를 추가했습니다. 로그인·잠금·권한과 재고·배치 검사는 유지했습니다.

[카운터](evidence/coverage-write-recovery.json) · [코드 52d50b0 CI](https://github.com/kimsoonil/CoreERP/actions/runs/46219138077). React 소스는 변경하지 않았으며 기존 V8 라인 96.62%·분기 91.17%를 유지합니다. Java 57개·React 61개·Playwright 4개는 총 122개입니다. 성능 실험은 이 테스트 수에 합산하지 않습니다.

## 이전 재검증 — 조회 SQL 개선

2026-11-28, 새 일회용 PostgreSQL 18.7에서 Java 21로 `clean verify`를 실행했습니다. Java **54개**, 라인 **85.46%(535/626)**·분기 **77.55%(152/196)**입니다. 빈 검색·창고/안전재고 필터·문자 `%`/`_`/`!`·사용 중지 상품 이력·페이지 총건수 회귀 검사를 추가했습니다. V902 인덱스와 기존 데이터 업그레이드 검사도 통과했습니다.

[카운터](evidence/coverage-soak-optimization.json) · [코드 6aa7e4d의 CI](https://github.com/kimsoonil/CoreERP/actions/runs/46149494559). React 업무 소스는 변경하지 않았으며 기존 V8 라인 96.62%·분기 91.17% 측정값을 유지합니다. 현재 CI의 React 61개·브라우저 4개와 Java 54개를 합하면 119개이며, 로컬 15분 성능 실험은 이 개수에 합산하지 않습니다. 커버리지가 MyBatis XML이나 SQL 실행계획의 검증을 대신하지 않습니다.

## 이전 재검증 — 2026-11-28

Java 53개·React 61개·브라우저 4개, 총 118개를 통과했습니다. 빈 전용 PostgreSQL 18.7 DB에서 Java 21로 다시 측정한 결과 Java 라인 **84.66%(530/626)**·분기 **77.04%(151/196)**, React V8 라인 **96.62%(372/385)**·분기 **91.17%(310/340)**입니다. 기존 포함/제외 범위를 유지했습니다. 업무 소스는 변경하지 않고 출고·예약 취소 경합과 브라우저 매출 대조를 보강했으므로 커버리지 수치는 동일합니다. 프런트 빌드와 Java verify가 통과했습니다.

[현재 검증 코드 2317718의 CI 5개 작업 성공](https://github.com/kimsoonil/CoreERP/actions/runs/46029086322) · [현재 원본 카운터](evidence/coverage-workflow.json) · [시연과 재현](demo-walkthrough.md). 로컬에서는 Docker가 없어 임시 PostgreSQL을 사용했고, CI는 PostgreSQL 17·Testcontainers로 별도 검증합니다. 브라우저는 커버리지에 합산하지 않습니다.

## 이전 결과 — 부트스트랩·모달·오류·배치 재처리, 95% 목표

2026-11-24, 측정 범위를 유지하고 React 테스트 8개를 추가했습니다. 로컬 V8 라인은 **90.64% (349/385) → 96.62% (372/385)**, 분기는 **84.41% (287/340) → 91.17% (310/340)**입니다. 구문 96.33%(394/409), 함수 94.24%(180/191)입니다. CI 원본 V8 보고서에서도 동일한 372/385라인과 310/340분기를 확인했습니다. Vitest 61개와 빌드가 통과했으며, Java 52개·Playwright 4개와 합쳐 117개입니다.

[최신 카운터](evidence/coverage-react95.json) · [검증 코드 72e1496의 CI](https://github.com/kimsoonil/CoreERP/actions/runs/45338960592). Java 수치는 이전 빈 DB 측정값을 유지하고 React만 재측정했습니다. 테스트·설정·타입 선언의 기존 제외 조건을 그대로 사용했고 main.tsx를 포함한 전체 업무 TS/TSX 분모 385라인을 유지했습니다. Playwright는 이 수치에 합산하지 않습니다. CI 하한은 라인 95%, 구문·분기·함수 각각 80%입니다.

- main.tsx 라인 100%: 실제 root 마운트·Provider 연결·로그인 전환·테마 적용과 root 정리를 확인합니다. createRoot는 실제 구현을 호출하는 spy이며 가짜 root로 대체하지 않습니다.
- DailyBatch 라인 100%·분기 91.66%: 실패/중단에만 재처리 제공, 실행 날짜, 기간 변경/새로 고침, 상세 오류·Escape 닫기를 검사합니다.
- Documents 라인 96.38%·분기 93.33%: 발주·판매 취소 확인의 취소/확정, 처리 중 버튼 잠금 해제 후 상세 닫기와 상태 필터까지 검사합니다.
- Masters 라인 100%·Operations 라인 86.84%: 상품 모달 등록/수정/중지 취소의 무변경과 잠금 해제 실패/재시도를 검사합니다.

남은 라인은 api.ts의 일부 로그인 오류, Documents의 일부 모달 닫기, Inventory의 일부 검색/닫기, Operations의 일부 이력 셀·조회 기간·닫기입니다. 라인 100%도 모든 오류·경합·실제 브라우저 레이아웃을 보장하지 않으며 일부 분기가 남습니다.

## 이전 결과 — App·문서 생성 폼 보강, 80% 목표

2026-11-24, 포함/제외 설정과 업무 소스는 그대로 두고 테스트 14개를 추가했습니다. 전체 라인은 **74.54% (287/385) → 90.64% (349/385)**, 분기는 **72.94% (248/340) → 84.41% (287/340)**입니다. 구문 90.46%(370/409)·함수 83.24%(159/191)입니다. React 테스트 53개와 빌드가 통과했고, CI 원본 V8 보고서에서도 349/385라인과 287/340분기로 동일한 값을 확인했습니다. Java 52개·Playwright 4개를 포함하면 총 109개입니다.

[최신 카운터](evidence/coverage-react80.json) · [검증 코드 05a2318의 CI](https://github.com/kimsoonil/CoreERP/actions/runs/45334487149). 이번에는 React를 로컬 Vitest 4.1.12/V8·jsdom에서 재측정했으며 Java는 이전 빈 DB 측정값을 유지합니다. Playwright는 커버리지에 합산하지 않았습니다. CI 라인·구문·분기·함수 하한은 각각 80%입니다.

- App: 라인 100%·분기 95%. 세션 조회 대기와 익명/로그인 전환, 역할별 직접 URL·메뉴, 관리자 화면 이동, 캐시 정리·세션 만료·이벤트 정리, 로그아웃 실패 재시도, 미등록 경로 이동을 검사합니다.
- Documents: 라인 90.36%·분기 91.42%. 창고/거래처/품목 필수값, 다품목 숫자 입력·중복 품목 방지·품목 제외, 생성 후 상세 전환, 판매 주문의 매입 단가 필드 제외와 멱등 요청 키의 재시도/입력 변경 수명을 검사합니다.
- `main.tsx`는 제외하지 않았으며 0%입니다. 일부 모달 닫기·업무 오류·배치 이력 재처리 UI 분기 등은 여전히 남습니다. 라인 100%인 App도 모든 라우트·역할 조합이나 비동기 경합을 완전히 검증했다는 뜻은 아닙니다. 실제 권한과 데이터 정합성은 별도 서버·브라우저 테스트와 함께 판단합니다.

## 이전 결과 — React 라인 70% 목표

2026-11-23, 측정 포함/제외 범위를 바꾸지 않고 React 화면 테스트 12개를 추가했습니다. 라인 **42.33% (163/385) → 74.54% (287/385)**, 분기 **43.82% (149/340) → 72.94% (248/340)**입니다. 구문 72.86%·함수 67.53%입니다. React 테스트 39개가 통과했습니다. Java 52개·Playwright 4개와 합쳐 총 95개입니다.

[최신 카운터](evidence/coverage-react70.json). [최신 CI](https://github.com/kimsoonil/CoreERP/actions/runs/45038283486)의 React 원본 보고서도 라인 287/385, 분기 248/340으로 동일합니다. Java 소스·테스트는 이번에 변경하지 않았습니다. 로컬 Java 수치는 이전 빈 DB 측정값을 유지하며 React만 다시 측정했습니다.

상품·거래처 등록/수정/사용 중지와 역할 제한, 재고 조정 실패 재시도의 멱등 키와 필터, 큰 정수 매출·기간 변경, 계정 생성/잠금과 대시보드 권한 링크를 검사했습니다. 라인 70%·구문 70%·분기 70%·함수 65%를 CI 하한으로 설정했습니다.

App.tsx와 main.tsx도 제외하지 않았으며 현재 V8 라인은 0%입니다. 문서 생성 폼·일부 오류/재시도 분기도 남습니다. 커버리지는 브라우저/DB 업무 검증을 대신하지 않습니다.

## 앞선 측정 이력


2026-11-22~23, 개인 프로젝트의 동일 업무 소스에 대해 기존 테스트와 보강 테스트를 각각 실행했습니다. 운영 배포 전입니다.

| 측정 대상 | 보강 전 라인 | 보강 후 라인 | 보강 전 분기 | 보강 후 분기 |
| --- | ---: | ---: | ---: | ---: |
| Java 전체 | 82.43% (516/626) | 84.66% (530/626) | 71.94% (141/196) | 77.04% (151/196) |
| React 전체 | 21.29% (82/385) | 42.33% (163/385) | 17.94% (61/340) | 43.82% (149/340) |

카운터 원본 요약: [보강 전](evidence/coverage-before.json) · [보강 후](evidence/coverage-after.json). 기존 테스트 기준 소스는 `aee3b33931b9754b65fb12a169512989fd7df96c`이며, 동일한 JaCoCo/V8 측정 설정을 적용한 뒤 실행했습니다. 테스트 수는 Java 46→52개, Vitest 17→27개입니다. 별도 Playwright 4개는 아래 커버리지에 합산하지 않습니다.

## 측정 범위와 재현

- Java: JaCoCo 0.8.14, Java 21, 전체 컴파일 클래스 포함(별도 제외 없음). 단위·MockMvc·실제 DB 통합 테스트를 함께 실행합니다. MyBatis XML/SQL 자체의 커버리지 수치는 아닙니다.
- React: Vitest 4.1.12 V8, jsdom, `src/**/*.{ts,tsx}` 전체 포함. 미검사 파일도 0으로 포함합니다. 테스트·테스트 설정·타입 선언만 제외합니다. 실제 브라우저 레이아웃 검증 비율이 아닙니다.
- 로컬 PostgreSQL 18.7의 일회용 `_test` DB, 각 측정을 새 빈 DB에서 시작해 계정 초기 생성 경로까지 같은 조건으로 전후 비교했습니다. 재사용 DB에서 계정 초기 생성이 생략되면 수치가 달라질 수 있습니다. CI는 PostgreSQL 17 Testcontainers에서 다시 검사하고 별도 HTML/XML·V8 보고서를 아티팩트로 저장합니다. CI 원본 아티팩트에서도 Java 라인 84.66%·분기 77.04%, React 라인 42.33%·분기 43.82%로 같은 카운터를 확인했습니다.

[검증 코드 db43809의 CI 5개 작업 성공](https://github.com/kimsoonil/CoreERP/actions/runs/45035789487).

```sh
cd backend
./mvnw clean verify
# target/site/jacoco/index.html, jacoco.xml
cd ../frontend
npm ci
npm run test:coverage
# coverage/index.html, coverage-summary.json, coverage-final.json
```

루트에서 측정 카운터를 추출하려면:

```sh
python3 tools/summarize-coverage.py --java backend/target/site/jacoco/jacoco.xml --react frontend/coverage/coverage-summary.json --output /tmp/coreerp-coverage.json
```

회귀 방지 기준: Java 라인 83%·분기 75%, React 라인/구문/분기 70%·함수 65%. 전체가 충분히 검증됐다는 목표치가 아니라 이번에 확보한 검증이 줄어드는 것을 잡는 하한입니다.

## 발견한 공백과 추가 검증

Java는 동일 상품의 중복 발주 라인 정규화·단가 충돌·합산 상한, 중복 판매 라인의 예약과 반복 취소, 부분 입고 후 취소/재승인 거부, 마지막 활성 관리자 잠금 차단·UTF-8 비밀번호 상한, 거래처 사용 중지 후 신규 거래 차단과 기존 이력 보존을 DB 결과와 함께 검사했습니다(6개).

React는 발주·판매 Documents 화면이 기존 Vitest에서 0%였습니다. 실제 MUI·React Query를 렌더링하여 역할별 작업 노출, 확인 전 변경 금지, 출고 실패 후 동일 요청 키 재사용, 출고 완료 후 취소, 부분 입고의 0·음수·소수 입력 차단과 양수 전송, 승인 확인 취소를 검사했습니다(5개). 로그인 빈 값·인증 실패 재시도·대기 중 재전송 방지(3개), 요청 키 수명과 업무 실패/성공 캐시 갱신(2개)도 추가했습니다.

보강 후 Documents 라인 62.65%·분기 74.28%, Login과 useTask 라인 100%입니다. 숫자만 채우는 렌더링 테스트 대신 상태·요청·오류·재시도 결과를 검사했습니다.

## 남은 검증

1차 보강 당시 React 전체 라인은 42.33%였으며, 이때 지적한 Inventory·Masters·Reports·Dashboard·Operations·RemoteSelect는 위 최신 테스트로 보강했습니다. App 라우팅/세션 화면 전환과 Documents의 생성 폼은 여전히 검사가 부족합니다. 기존 Playwright가 일부 업무를 다루더라도 이 V8 수치에는 포함되지 않습니다. Java도 직렬화/해시의 내부 오류, 일부 API·보안 오류 분기가 남습니다. 커버리지 통과가 모든 업무 조건·보안·동시성·성능을 보장하지 않습니다.
