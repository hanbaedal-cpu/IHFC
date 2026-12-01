# 근로복지공단 인천병원 장례식장 홈페이지 (IHFC)

Next.js + MongoDB + **Render 배포 전용** 장례식장 홈페이지입니다.

## 주요 기능

- 공개 홈페이지 (소개, 시설, 이용안내, 빈소현황, 오시는 길, 상담 신청)
- 관리자 로그인 후 홈페이지관리 · 업무관리
  - CMS 슬롯 편집 (`/admin/cms`)
  - 상담 · 문자 · 빈소 · 갤러리(업로드는 MongoDB 저장)
- 사이트맵 (`/sitemap`, `/ko/sitemap`)

## Render 배포

1. GitHub에 푸시
2. Render Web Service 생성 후 저장소 연결 (또는 `render.yaml` Blueprint)
3. 환경변수 등록
   - 필수: `MONGODB_URI`, `AUTH_SECRET`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`
   - 권장: `NEXT_PUBLIC_SITE_URL` (예: `https://ichfuneral.com`)
   - 선택: `SOLAPI_API_KEY`, `SOLAPI_API_SECRET`, `SOLAPI_SENDER`
4. 배포 후 도메인 연결

갤러리 이미지는 **MongoDB**에 저장됩니다. (JPEG/PNG/WebP/GIF, 최대 5MB)

## 문자 발송

Solapi 계정과 발신번호 사전등록이 필요합니다. 키가 없으면 실제 발송 없이 로그에 모의 발송으로 기록됩니다.
