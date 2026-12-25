# Current Task

## Goal

* 앱이 사용하지 않는 선수 API 서버와 관련 설정, 문서를 제거한다.

## Plan

* [x] 서버와 클라이언트 코드 제거
* [x] npm 스크립트, Vite 프록시, 배포 환경 변수 제거
* [x] README와 작업 문서의 대기 항목 정정
* [x] 빌드와 잔여 참조 확인

## Progress

* 빌드에 성공했고, `.work` 외에 서버를 참조하는 코드와 문서가 남아 있지 않다.

## Decisions

* 앱은 `supabasePlayerDataProvider`로 Supabase에 직접 연결하고 `callPlayerApi`를 호출하는 곳이 없어 서버를 제거했다. 접근 권한은 DB의 RLS가 결정한다.
* `backend/analysis`는 Web Worker가 사용하므로 유지한다.
* 지난 작업 문서의 과거 기록은 그대로 두고, 대기 항목만 정정했다.

## Pending

* 배포 후 실제 계정으로 로그인과 저장 확인.

## Issues (범위 밖, 미수정)

* `npx tsc --noEmit`에서 이번에 수정하지 않은 `front/apps/services/db.ts`, `db/lineupRepository.ts`의 타입 오류가 보고된다. 빌드에는 영향이 없다.

## Change Log

* 2026-12-25: 선수 API 서버 제거 및 빌드 확인.
