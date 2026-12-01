# CoreERP — ERP·SCM 통합관리

구매 발주부터 부분 입고, 창고별 재고, 판매 주문과 출고까지 연결한 **개인 개발 프로젝트**입니다. Java·SQL·업무 로직·운영 검증을 중심으로 만들었습니다. 회사 소스·실제 고객 데이터는 사용하지 않습니다.

기존 `flow-ledger`의 재고 잠금·멱등 요청·세션 보안 설계를 참고해 새 모노레포에서 확장했습니다. 기존 저장소, 게임 DB, 운영 배포본은 수정하지 않았습니다. **소유자 전용 운영 주소에 배포하고 합성 데이터의 전체 업무 흐름을 검증했습니다. 실제 업무 데이터 운영·상시 가용성은 별도 검증 대상입니다.**

## 소유자 전용 무료 데모

[CoreERP 접속](https://coreerp-soonil.netlify.app/) · [실제 배포·업무 검증 기록](docs/deployment-free.md). Netlify + Render Free + 새 Neon Free DB를 사용합니다. 로그인 화면은 공개되며 ERP API는 소유자만 접근합니다. Java 62·React 101·Playwright 10개 통과, CI 5개 작업 성공. 무료 휴면·사용량 제한이 있으며 실제 회사·고객 데이터를 사용하는 운영 환경으로 전환한 것은 아닙니다.

## 세션 복구와 실제 배포본 업무 검증

[느린 연결·세션 만료·연속 조작 검증](docs/session-resilience.md): 즉시 중복 실행 잠금, 만료된 변경 요청의 403 구분, 재로그인 뒤 이전 응답 무시, 안전한 CSRF 준비 재시도와 화면 복구 안내를 적용했습니다. 실제 소유자 재로그인 후 발주 #122→4+6 입고→판매 #97 예약 3개→출고/취소로 재고 10/0/10과 당일 매출 원복, 11월 30일 집계 166,000원·3건의 원본 일치·중복 실행 건너뛰기를 확인했습니다. 합성 데이터와 감사 이력은 보존합니다.

## 모바일 로그인·메뉴 후속 개선

[2026-12-01 개선·실제 화면](docs/mobile-ui.md): CoreERP 워드마크·작은 소제목, 비밀번호 아래에만 40자·허용 문자 안내, 모바일 업무 메뉴 열기·화면 이동 후 닫힘. React 70개·라인 96.86% 및 빌드 통과. 소유자 전용 무료 데모·업무용 운영 배포 전 상태를 유지합니다.

## 발주·입고·판매·출고 모바일 폼

[2026-12-01 개선과 실행 화면](docs/mobile-documents.md): 번호로 상세 열기, 모바일 수량·단가 입력과 생성 모달 하단 버튼, 초과 입고 차단, 창고·거래처 선택값 표시를 보완했습니다. [CI 5개 작업 통과](https://github.com/kimsoonil/CoreERP/actions/runs/46577184886), Java 62·React 74·브라우저 5개(총 141개), React 라인 96.91%. 390px·1280px에서 전체 업무 흐름을 검증했습니다. 소유자 전용 무료 데모·업무용 운영 배포 전입니다.

## 상품·재고·매출 모바일 후속 개선

[2026-12-01 실제 화면·검증](docs/mobile-stock-reports.md): SKU로 상품/재고 폼 열기, 예약 수량을 보호하는 조정 검증, 빠른 매출 기간·터치 차트·오류 표시를 보완했습니다. [CI 5개 작업 성공](https://github.com/kimsoonil/CoreERP/actions/runs/46579645323), Java 62·React 80·브라우저 6개(총 148개), React 라인 97.30%. 320px·390px 검사와 기존 전체 거래 흐름을 통과했습니다. 소유자 전용 무료 데모·업무용 운영 배포 전 상태를 유지합니다.

## 거래처·창고·운영 화면 모바일 후속 개선

[2026-12-01 개선·검증 자료](docs/mobile-operations.md): 거래처·창고 코드로 수정/검색 초기화, 첫 열의 감사 로그 상세, 집계 결과·실행 이력 상세와 실패 재처리, 날짜 오류 차단·모바일 상세 표를 보완했습니다. [최신 CI 5개 작업 성공](https://github.com/kimsoonil/CoreERP/actions/runs/46657933552), 총 157개 테스트·React 라인 97.19%. 소유자 전용 무료 데모·업무용 운영 배포 전 상태를 유지합니다.

## 빠르게 살펴보기

[p50·쓰기 지연 후속 분석과 재측정](docs/soak-write-recovery.md): 매출을 한 SQL·한 스냅샷으로 통합하고 계정 상태 조회와 집계 버전 중복 갱신을 줄였습니다. 인덱스 제거 후보는 읽기 회귀로 채택하지 않았습니다. 같은 날 기준·최종 15분 측정, 원본 요청, 재고 정합성과 제외한 실행의 사유를 함께 공개합니다. **운영 배포 전**입니다.

| 확인할 내용                               | 위치                                                                                   |
| ----------------------------------------- | -------------------------------------------------------------------------------------- |
| 트랜잭션·행 잠금·부분 입고·출고 취소      | [BusinessService.java](backend/src/main/java/dev/coreerp/BusinessService.java)         |
| 직접 작성한 JOIN·CTE·윈도 함수            | [CoreMapper.xml](backend/src/main/resources/mapper/CoreMapper.xml)                     |
| 재고·상태·FK 제약조건                     | [V1__coreerp.sql](backend/src/main/resources/db/migration/V1__coreerp.sql)             |
| 동시 요청·중복 처리·강제 장애 롤백 테스트 | [CoreIntegrationTest.java](backend/src/test/java/dev/coreerp/CoreIntegrationTest.java) |
| PostgreSQL Testcontainers 구성            | [PostgresTestSupport.java](backend/src/test/java/dev/coreerp/PostgresTestSupport.java) |
| SQL 실행계획 전후 측정                    | [sql-performance.md](docs/sql-performance.md)                                          |
| API 명세                                  | [Swagger 실행 방법](docs/api.md) · [OpenAPI JSON](docs/openapi.json)                   |

## 업무 시연과 설계 설명

[발주부터 매출 집계까지 5분 시연](docs/demo-walkthrough.md)에서 입력 순서·단계별 재고·매출 예상값과 실제 실행 화면을 볼 수 있습니다. [SQL·동시성 설계](docs/sql-concurrency.md)는 행 잠금·요청 중복·출고/취소 경합을 코드와 테스트에 연결합니다. [운영 준비 문서](docs/operations.md)는 장애 재처리와 미검증 운영 항목을 구분합니다. **운영 배포 전 상태를 유지합니다.**

## 로컬 운영 검증

[백업·복원·연결 장애·HTTP 부하 실험](docs/local-operations.md)을 일회용 합성 DB에서 실행했습니다. 25개 테이블·시퀀스 복원 일치, 복원 API 로그인·매출 대조, 출고 중 DB 연결 종료 후 전체 롤백과 동일 키 재시도, 30초 조회 부하 및 재고 경합을 확인했습니다. [실행 도구](tools/operations-check.mjs) · [원본 측정 JSON](docs/evidence/local-operations.json). 실제 운영 성능·서버 failover·RTO/RPO 검증은 아닙니다. **운영 배포 전입니다.**

## WAL 복구·전체 서비스 장애·15분 혼합 부하

[실제 검증 결과와 재현](docs/recovery-soak.md): 물리 기본 백업·WAL로 거래 A 이후/B 이전의 이름 있는 지점 복구, API·PostgreSQL 전체 프로세스 종료 후 커밋 보존·진행 중 출고 롤백·동일 키 재시도를 확인했습니다. 독립 세션 8개의 15분 혼합 부하는 143,481건 모두 성공, 전체 p95 11.23ms, 주문·출고·취소 8,618사이클 후 재고 정합성을 통과했습니다. 분별 p95 증가와 자원 표본·한계도 공개합니다. [원본 JSON](docs/evidence/recovery-soak.json) · [요청별 CSV(gzip)](docs/evidence/recovery-soak-samples.csv.gz). 물리 서버 전원 차단·원격 백업·다중 노드 failover·24시간 부하 검증과 운영 배포는 하지 않았습니다.

## 15분 지연 증가의 SQL 분석·전후 재측정

[빈 재고 검색·취소 이력 스캔 분석과 개선](docs/soak-optimization.md): SQL을 단순화하고 확정 출고 부분 인덱스를 추가했습니다. 같은 조건의 15분·8세션에서 전체 p95는 **11.23→7.99ms**였으나 p50와 쓰기 p95는 증가했습니다. 읽기 비용 개선과 쓰기·중앙값 회귀를 함께 공개하며 모든 요청이 빨라졌다고 주장하지 않습니다. [업무별 비교 원본](docs/evidence/soak-comparison.json). 운영 배포 전입니다.

## 기술 구성

- Frontend: React·TypeScript·Vite, MUI / MUI DataGrid, TanStack Query(React Query), React Hook Form, React Router
- Backend: Java 21, Spring Boot 3.5.16, Spring Security, MyBatis 3.0.5, Bean Validation, springdoc OpenAPI
- Database: PostgreSQL 17, Flyway, 직접 작성한 SQL
- 운영·검증: Docker Compose, GitHub Actions, JUnit 5·MockMvc·Testcontainers, Vitest, Playwright

```mermaid
flowchart LR
 B[React · MUI DataGrid] -->|동일 출처 HTTP · 세션 · CSRF| N[Nginx]
 N --> C[Spring Boot API · 역할 권한]
 C --> S[업무 서비스 · 트랜잭션]
 S --> M[MyBatis SQL Mapper]
 M --> P[(PostgreSQL)]
```

## MVP 구현 범위

- ADMIN / PURCHASE / WAREHOUSE / SALES 역할, 로그인·로그아웃, 메뉴 및 API 권한
- 관리자 계정 생성·잠금/해제, 잠긴 계정의 기존 접속 차단, 로그인 성공·실패·업무 감사 로그
- 상품·공급업체·고객사·창고 등록/조회/수정/사용 중지(과거 이력 보존), 검색·서버 페이지 조회
- 창고별 현재고·예약·가용 재고, 안전재고 미만 필터, 사유를 기록하는 재고 조정
- 다품목 구매 발주 → 승인 → 품목별 부분 입고 → 입고 완료, 미입고 수량·재고 상한 검증
- 판매 주문과 원자적 재고 예약 → 전체 출고 확정 → 출고 취소 및 재고 복원
- 동시 재고 요청 행 잠금, 문서 상태 잠금, 요청 키·내용 해시를 통한 중복 반영 방지
- 한국 시간 기준 기간·상품·고객사별 출고 매출, 발주·입고·출고 건수·수량, 재고 이력
- 표준 오류 응답, Swagger, Flyway, 데이터 제약조건, 테스트·빌드·Docker 기동 CI

부분 출고·부분 출고 취소, 반품·회계 정산·세금·할인·결제, 다중 회사 테넌트, 비밀번호 변경 UI·재설정, 알림/파일 업로드는 포함하지 않습니다. **2차 일별 집계 배치는 구현·검증했습니다.** 여러 역할을 같은 사용자에 연결하는 DB 구조는 있으나 사용자 생성 UI는 한 역할씩 지정합니다.

## 2차 개발 — 일별 집계

ADMIN 전용 수동 실행과 선택형 KST 자동 스케줄을 제공합니다. 원본 버전 기반 중복 건너뛰기, 동시 실행 차단, 스냅샷 정합성, 실패 롤백·재처리 및 커밋 후 이력 복구를 구현했습니다. [설계·실행·제약](docs/daily-batch.md) · [집계 SQL](backend/src/main/resources/mapper/DailySummaryMapper.xml) · [전용 테스트](backend/src/test/java/dev/coreerp/DailySummaryIntegrationTest.java)

![일별 집계 배치](docs/images/daily-batch.png)

## 실행 — Docker Compose

Docker Engine + Compose가 필요합니다.

```sh
cp .env.example .env
# .env의 세 비밀번호를 서로 다른 임의 값으로 설정(앱 계정 12자 이상, UTF-8 72바이트 이하)
docker compose up --build -d --wait
```

- 화면: **http://localhost:8088**
- Swagger: **http://localhost:8088/swagger-ui.html**
- DB·API는 호스트 포트를 공개하지 않으며, 화면 포트도 기본 127.0.0.1에만 연결합니다.
- 로그인 계정: `admin`은 APP_ADMIN_PASSWORD, `purchase` / `warehouse` / `sales`는 APP_DEMO_PASSWORD
- demo 프로필에서 합성 상품 10,000개, 창고 3개, 공급사 20개, 고객사 30개, 발주 120건, 부분 입고 12건, 판매 주문 95건(출고 90건·예약 5건)을 처음 한 번 생성합니다.
- 신규 빈 환경은 APP_PROFILE=default로 시작합니다. demo를 넣은 DB를 운영용으로 전환하지 말고 새 DB/볼륨을 준비하세요. 프로필 변경만으로 더미데이터가 삭제되지는 않습니다.
- `docker compose down`은 컨테이너를 종료하며 DB 볼륨은 보존합니다.

## 독립 개발 실행

Java 21, Node 24, 별도 PostgreSQL DB가 필요합니다. Maven Wrapper를 포함했습니다.

```sh
# DB_URL=jdbc:postgresql://localhost:5432/coreerp
# DB_USER, DB_PASSWORD, APP_ADMIN_PASSWORD, APP_DEMO_PASSWORD를 로컬 환경에 설정
cd backend
./mvnw spring-boot:run -Dspring-boot.run.profiles=demo
```

다른 터미널:

```sh
cd frontend
npm ci
npm run dev
```

프런트 http://127.0.0.1:5173 은 `/api`와 Swagger 경로를 8080 API로 프록시합니다. Java API만 별도로 실행하거나 React 화면만 개발할 수 있습니다. API가 없으면 화면의 실제 조회·변경은 작동하지 않습니다. 브라우저 저장 기반의 가짜 업무 데이터로 대체하지 않습니다.

## 검증

[커버리지 측정·전후 비교·남은 검증](docs/coverage.md): Java 라인 86.96%·분기 79.09%, React 라인 96.62%·분기 91.17%. 전체 소스를 포함한 로컬 측정이며 Playwright 커버리지는 합산하지 않습니다.

```sh
cd backend
./mvnw verify                         # Docker에서 PostgreSQL 17 Testcontainers 자동 실행
cd ../frontend
npm ci
npm test
npm run build
npx playwright install chromium
# demo API와 Vite를 실행하고 APP_ADMIN_PASSWORD / APP_DEMO_PASSWORD를 설정한 뒤
npm run test:e2e
```

로컬에 Docker가 없으면 테스트 전용 PostgreSQL의 DB_URL / DB_USER / DB_PASSWORD를 지정해 같은 Java 테스트를 실행할 수 있습니다. 테스트는 초기화 전 DB 이름이 `_test`로 끝나는지 검사하며 업무 테이블을 비웁니다. **실제 데이터베이스에는 테스트 주소를 연결하지 마세요.**

검증 항목: 초과 출고/예약 거부, 동시 요청 재고 정합성, 중복 출고 단일 차감, 부분 입고 초과 거부, 강제 DB 장애 전체 롤백, 권한·CSRF·계정 상태, 원본 거래와 SQL 집계 일치. 브라우저는 실제 API로 상품 생성 → 발주 → 두 번 부분 입고 → 판매 예약 → 출고 → 매출 +3,000원·1건 → 취소 후 재고·매출 원복, 모바일 메뉴, 1만 상품 페이지 이동·검색을 검사합니다.

최신 검증 완료: Java 단위·통합 테스트 62개, 프런트 단위·컴포넌트 테스트 101개, 브라우저 검사 10개(총 173개). [GitHub Actions 5개 작업 전체 성공](https://github.com/kimsoonil/CoreERP/actions/runs/46668137627). CI는 같은 코드의 Testcontainers, 프런트, 브라우저, Docker 기동, SQL 벤치마크를 실행하며 원격 결과는 Actions 기록을 확인하세요. 미실행 검사를 통과했다고 간주하지 않습니다.

## 설계·측정·포트폴리오 문서

- [구조와 역할](docs/architecture.md)
- [ERD와 테이블 제약](docs/erd.md)
- [업무 상태·잠금·재시도](docs/business-flow.md)
- [API·권한·오류 응답](docs/api.md)
- [SQL 성능 전후 측정·재현](docs/sql-performance.md)
- [Java·React 테스트 구성과 실행](docs/testing.md)
- [검증 및 문제 해결](docs/troubleshooting.md)
- [이력서용 프로젝트 요약](docs/resume-summary.md)

![출고 상세](docs/images/shipment.png)

운영 서버 공개 전에는 TLS/COOKIE_SECURE, 비밀 관리, DB 최소 권한·백업, 로그인 요청 제한·비밀번호 재설정 절차, 세션 만료와 감사 로그 보존 정책을 마련해야 합니다. 현재 로컬 실행 설정을 곧바로 외부 서비스 운영 보장으로 보지 않습니다.
