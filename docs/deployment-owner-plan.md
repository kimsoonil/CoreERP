# Free owner demo update (2026-11-30)

User selected Netlify + Render Free + a NEW Neon Free PostgreSQL project. No paid resources or upgrades are authorized. The reviewed blueprint now uses `plan: free`; no Render database is created. Deployment completed and verified; see [actual deployment evidence](deployment-free.md). Existing game data is not connected. The pricing proposal below is historical and NOT the selected plan.

The frontend probes only `/api/health`, with a bounded wait and a manual retry screen for sleeping servers. It never replays order/shipment POST requests to warm up a server. React 65 tests passed; local line coverage is 96.01% (386/402). Remote purchase/receipt/shipment/cancellation, batch rerun and service restart have now been verified.

---

# 소유자 전용 원격 배포 준비

2026-11-29. **비용 확인 대기 / 원격 서비스 미생성 / 운영 배포 전.**

## 제안 구성과 비용

- 화면: 기존 Netlify 계정의 별도 CoreERP 프로젝트. 기존 포트폴리오는 유지합니다.
- Java API: Render 유료 Starter, 월 $7부터, 싱가포르. 자동 증설·별도 작업 서버·유료 빌드 옵션은 사용하지 않습니다. 트래픽 등 포함량 초과 비용과 세금·환율은 별도입니다. 실제 생성 화면의 요금이 다르면 생성 전에 다시 확인합니다.
- DB: 새 Neon Free PostgreSQL, 공식 무료 범위(프로젝트당 1GB·월 100 CU-hours). 30일 만료는 없고 한도와 비활성 시 중단이 있습니다. 유료 전환은 별도 승인을 받습니다. 기존 게임/Supabase DB는 연결하지 않습니다.
- 월 $7은 기본 서버 요금이며 모든 사용량을 포함한 고정 상한이 아닙니다. Netlify 기존 계정의 요금·사용량도 생성 전에 확인합니다.

[Render Docker 요금](https://render.com/hosting/docker) · [Neon 요금](https://neon.com/pricing)

## 준비한 구현

`demo,owner` 프로필은 새 전용 DB에 합성 데이터를 생성하되 공용 역할 계정은 만들지 않습니다. `APP_OWNER_USERNAME`과 정확히 일치하는 계정만 인증할 수 있습니다. 다른 ADMIN 계정과 기존 세션도 서버에서 거부하며, 비인증 API·Swagger 접근을 막습니다. 로그인 화면 자체는 열리지만 ERP 데이터와 기능은 소유자 인증 뒤에만 제공합니다. 잠금·CSRF·로그아웃·RBAC는 유지합니다.

`deploy/render-owner.yaml`은 검토용이며 자동 생성·배포되지 않습니다. 관리자 비밀번호는 Render의 무작위 비밀 생성 기능으로 만들고 코드·문서·빌드 변수에 넣지 않습니다. DB 연결 정보는 서버 측 비밀 설정에만 저장합니다. Netlify에는 비밀이 아닌 `COREERP_API_ORIGIN`만 지정합니다.

JVM 힙 192MiB 제한으로 로컬 실행을 검사했습니다. 이것은 실제 512MiB 컨테이너 검증이 아닙니다. 원격 메모리 부족이 발생하면 임의로 상위 유료 요금제로 변경하지 않고 결과와 추가 비용을 알립니다.

소유자 프로필의 DB 풀은 최대 4개·최소 유휴 0개, 유휴 60초 회수·keepalive 꺼짐입니다. 비활성 DB를 불필요하게 깨우는 연결을 줄이기 위한 설정이며 무료 사용량 한도를 보장하지는 않습니다. 기존 15분 성능 측정의 DB 풀 12개와는 다른 원격 배포 설정입니다.

## 확인 후 실제 배포 순서

1. 월 기본 비용 확인 후 Render·Neon 계정을 연결합니다. 신규 가입 약관·카드 등록 등 직접 처리가 필요한 화면은 사용자에게 넘깁니다.
2. 새 전용 DB를 만들고 TLS 연결을 구성합니다. 실제 비밀 값은 공개 출력하지 않습니다.
3. 검증한 코드로 Java 서버를 생성하고 소유자 프로필·비밀 값·보안 쿠키를 설정합니다.
4. 건강 상태와 소유자/비소유자 직접 API를 확인한 뒤 Netlify에 연결합니다.
5. Netlify 경유 쿠키·CSRF·로그인/로그아웃, 발주→부분 입고→판매 예약→출고→취소→매출, 서버 재시작 후 영속성을 검사합니다. 소유자가 로그인 정보를 안전하게 확인하도록 안내합니다.
6. 실제 성공한 링크와 원격 검증 결과만 포트폴리오에 반영합니다. 외부 체험용 데모이며 업무용 운영 준비와는 구분합니다.

로컬 Java 회귀 테스트 62개가 통과했습니다. 소유자 정책 5개는 비인증 API/문서 차단, 올바른 비소유자 비밀번호와 ADMIN 세션 거부, 소유자 로그인·CSRF·로그아웃, 잠금과 정확한 이름 비교를 검사합니다. 기존 성능 측정의 코드·조건과 이 보안 변경은 별개이며 원격 성능 수치로 재사용하지 않습니다.
