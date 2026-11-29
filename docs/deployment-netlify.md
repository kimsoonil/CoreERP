# Netlify 프런트엔드와 Java API 연결

현재 상태: 배포 설정과 로컬 빌드 검증 완료, **실제 Java 서버·전용 PostgreSQL 미연결 / ERP 운영 배포 전**. Netlify 로그인만으로 Spring Boot와 DB가 생성되지는 않습니다. 프런트만 배포된 상태를 정상 ERP 데모로 표시하지 않습니다.

## 연결 구조

브라우저 → Netlify React 화면 → 같은 출처 `/api/*` 프록시 → HTTPS Spring Boot → 전용 PostgreSQL입니다. 기존 게임 DB를 사용하거나 변경하지 않습니다. API 주소는 공개 정보이며 DB 비밀번호·관리자 비밀번호는 Netlify 빌드 변수나 Vite 변수에 넣지 않습니다.

저장소 루트 `netlify.toml`은 `frontend`에서 `npm run build:netlify`를 실행하고 `dist`를 배포합니다. Netlify의 **빌드 환경 변수** `COREERP_API_ORIGIN`에는 실제 API의 HTTPS 원점만 지정합니다. 경로·쿼리·인증정보·로컬 주소는 거부합니다. `/api/*`를 실제 서버로 전달한 뒤 SPA 라우트 fallback을 적용하므로 직접 URL과 새로고침도 처리합니다.

```sh
cd frontend
npm ci
npm run test:netlify
COREERP_API_ORIGIN=https://YOUR-REAL-API-HOST npm run build:netlify
```

`example.com` 등 예시 주소로 검증한 로컬 빌드 결과는 배포하지 않습니다. API 도메인과 DB가 없는 상태에서 사용자에게 정상 로그인 링크를 제공하지 않습니다.

## 실제 서버 연결에 필요한 사항

- Java 21 실행 환경 또는 `backend/Dockerfile`을 실행할 서버, 별도 영속 PostgreSQL.
- 서버 측 비밀 설정 `DB_URL`, `DB_USER`, `DB_PASSWORD`, `APP_ADMIN_PASSWORD`, HTTPS의 `COOKIE_SECURE=true`.
- 소유자 전용이면 소유자만 로그인할 수 있도록 계정 정책을 실제 검증해야 합니다. 현재 RBAC는 로그인 가능한 모든 계정을 허용하므로 **demo 역할 계정이 활성화된 DB를 그대로 외부에 배포하지 않습니다**. 기존 Sites의 소유자 접근 제한이 Netlify로 자동 이전되는 것도 아닙니다.
- Flyway는 새 CoreERP 전용 DB에서 실행하며 복구 가능한 백업과 서버 설정을 준비합니다.
- Netlify 프록시를 통한 세션 쿠키·CSRF·로그인/로그아웃, 직접 API의 비인증/비소유자 차단, 발주→입고→예약→출고→취소·집계, 서버 재시작 후 데이터 영속성을 확인한 뒤 실제 데모 링크를 연결합니다.
- Netlify 프록시의 26초 제한이 있으므로 긴 배치 실행은 실행 접수 후 상태 조회 방식 등의 별도 검토가 필요합니다. 로컬 배치 성공만으로 원격 제한을 통과했다고 간주하지 않습니다.

## 검증 범위

Node 기본 테스트 3개: 누락·HTTP·loopback 주소 거부, 인증정보·경로·쿼리·fragment 거부, API 우선 프록시와 SPA fallback 순서. 예시 HTTPS 원점으로 React 빌드와 `_redirects` 생성도 로컬 검증했습니다. 이는 122개 업무 테스트와 별도이며 원격 API·DB 연결 성공을 뜻하지 않습니다.

[Netlify Vite 공식 안내](https://docs.netlify.com/build/frameworks/framework-setup-guides/vite/) · [프록시 공식 안내](https://docs.netlify.com/manage/routing/redirects/rewrites-proxies/)
