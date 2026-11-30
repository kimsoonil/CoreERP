# 소유자 전용 무료 데모 배포 검증

2026-11-30 · **무료 데모 배포 완료 / 업무용 운영 배포 전**

- 데모: https://coreerp-soonil.netlify.app/
- API: https://coreerp-owner-api.onrender.com
- 구성: Netlify Free Legacy + Render Free(싱가포르, 512MB) + 별도 Neon Free PostgreSQL 18(싱가포르).
- 기존 게임·Supabase 데이터와 기존 ERP 배포본은 변경하지 않았습니다. 유료 요금제·카드 등록·유료 부가 기능은 적용하지 않았습니다. 무료 한도와 휴면 제한은 적용됩니다.

## 접속과 보안

로그인 화면은 공개되며 ERP 데이터·API는 소유자 계정만 접근할 수 있습니다. 아이디는 `admin`, 비밀번호는 소유자의 Render 서비스 Environment에서 `APP_ADMIN_PASSWORD`를 확인합니다. 비밀번호와 DB 자격 정보는 저장소·프런트엔드·검증 파일에 저장하지 않습니다. Netlify 전체 사이트 비밀번호 차단을 사용한 것은 아닙니다.

비인증 상품 API와 실제 API의 Swagger는 401, health는 200입니다. 세션 쿠키 Secure·HttpOnly·SameSite=Lax를 확인했습니다. Netlify의 `/v3/api-docs`는 SPA HTML로 돌아오므로 Swagger 주소로 사용하지 않습니다. [HTTP 검증 기록](evidence/remote-http-checks.json)

무료 API는 휴면 후 기동이 늦어질 수 있습니다. 첫 기동은 약 95초였습니다. 화면의 연결 재시도를 사용하며, 서버를 깨우기 위해 주문·출고 요청을 자동 재전송하지 않습니다. 자동 배치는 비활성화되어 있고 관리 화면에서 실행합니다.

## 실제 원격 업무 검증

| 단계 | 확인 결과 |
| --- | --- |
| 합성 상품·발주 #121 | 10개 발주 승인 |
| 부분 입고 | 4개 후 6개, 누적 10개 완료 |
| 판매 #96 예약 | 현재/예약/가용 재고 10/3/7 |
| 3개 출고 | 재고 7/0/7, 매출 +3,000원·1건 |
| 출고 취소 | 재고 10/0/10, 월·일 매출 원래 값 복원 |
| 11월 29일 집계 | 매출 184,000원·출고 3건, COMPLETED |
| 같은 집계 재실행 | SKIPPED, 집계·원본 버전 1 유지 |
| Render 서비스 실제 재시작 | 재로그인, 재고·집계·실행 이력 보존 |

[기계 판독 검증 요약](evidence/remote-deployment.json). 검증용 상품·문서는 합성 데이터이며 감사 이력으로 남겼습니다.

![재시작 후 대시보드](images/remote-dashboard.jpg)
![취소 후 재고](images/remote-inventory.jpg)
![원격 일별 집계](images/remote-batch.jpg)
![출고 후 기간별 매출](images/remote-sales.jpg)

## 빌드·재배포

백엔드 배포 소스는 `4e56ba9`, 프런트엔드 배포 내용은 `08235ad`입니다. [CI 5개 작업 통과](https://github.com/kimsoonil/CoreERP/actions/runs/46395730950): Java 62·React 65·Playwright 4개, 합계 131개. 별도 Netlify 구성 검사 3개도 통과했습니다. 최신 로컬 React 라인 96.01%(386/402), Java 라인 86.96%(567/652)입니다.

Netlify는 Git 연동 없이 수동 ZIP 배포했습니다. `frontend`에서 `VITE_SERVER_WAKE=true COREERP_API_ORIGIN=https://coreerp-owner-api.onrender.com npm run build:netlify` 실행 후 `dist` 내용물을 ZIP으로 만들어 같은 프로젝트에 업로드합니다. 생성된 `_redirects`, `_headers`를 포함해야 합니다. 비밀은 프런트 빌드 변수에 넣지 않습니다. Render 자동 배포는 꺼져 있으며 백엔드 변경 시 수동 배포합니다. DB는 Flyway 마이그레이션을 사용하고 초기화·삭제하지 않습니다.

이번 원격 검증은 업무 흐름·접근 제한·프로세스 재시작의 지속성을 확인한 것입니다. 원격 동시성 부하·장애 주입·PITR·물리 서버 복구를 실행했다고 주장하지 않습니다. 기존 로컬 15분 부하 수치는 무료 서버 성능과 다르며 업무용 운영 안정성을 보장하지 않습니다.
