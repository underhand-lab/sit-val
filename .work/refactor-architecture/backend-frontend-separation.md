# Current Task

## Goal

* 단일 저장소에서 React/Vite 프론트엔드와 UI에 종속되지 않는 도메인 로직 계층을 분리한다. `backend/`에는 선수 데이터 API와 분석 도메인 모듈을 두며, 흡수 마르코프 계산은 분석 모듈을 브라우저 Web Worker 진입점에서 실행해 사용자 기기에서 처리한다.

## Plan

* [x] **프론트엔드 경로 및 호출 범위 확정** — `@apps` 앱 코드, 앱 진입점, 공용 패키지 경계 및 선수 저장소 호출을 확인했다. 선수 조회·검색·저장·삭제 흐름과 선수·리그·라인업 계산 입력 및 현행 결과 타입을 확인했다.
* [x] **백엔드 진입점과 모듈 경계 구성** — 프론트 앱을 `front/apps/`로 이동하고 Vite·TypeScript 별칭과 HTML 진입점을 갱신했다. `backend/players/` 서버와 `backend/analysis/` 계산 모듈을 만들었다.
* [x] **선수 데이터 이전** — 기존 playerRepository 호출 인터페이스를 유지하는 HTTP 어댑터를 추가하고, 요청별 Supabase 액세스 토큰을 전달해 사용자 확인 및 RLS를 적용한다. 복수 테이블 쓰기에서 발생할 수 있는 부분 실패는 유지보수 항목으로 남겼다.
* [x] **흡수 마르코프 Worker 구성** — 기존 계산 함수를 UI 코드와 분리해 Worker에서 호출하고, 타격·주루 입력과 라인업 크기를 검사하며 응답 타입 및 오류 전달을 추가했다.
* [x] **분석 화면 전환** — 선수·리그·라인업 모델 훅을 Worker 클라이언트에 연결하고 입력 변경 시 이전 요청 응답을 무시한다. 로딩 및 오류 표시를 연결했다.
* [ ] **통합 검증** — GitHub Pages 빌드, Worker 번들, 로컬 API 서버 시작과 미인증 저장 거절은 확인했다. Supabase 실데이터 조회·저장 권한과 기존 기록 호환 검증은 네트워크 및 API 호스트 미정으로 대기한다.

## Progress

* 선수 앱을 `@apps/`에서 `front/apps/`로 이동하고 앱 진입점, 별칭, TypeScript 포함 경로를 갱신했다. 공용 UI와 분석 패키지는 기존 위치에 유지했다.
* 선수 조회·검색·목록·내 기록·팀별 선수·등록·저장·삭제 호출을 HTTP 어댑터에 연결했다. API는 요청별 액세스 토큰으로 사용자 정보를 검증하고 Supabase RLS가 적용되도록 동일 토큰을 DB 호출에 전달한다.
* `backend/analysis`의 UI 비종속 계산을 Worker에서 수행하도록 선수·리그·라인업 훅을 전환했다. 새 입력이 들어오면 이전 계산 응답을 화면에 반영하지 않으며 로딩·오류 상태를 표시한다.
* `npm run build` 성공, API 서버 `localhost:3001` 시작 성공, 서비스 계층에서 미인증 등록 요청의 401 거절 및 서버 JS 문법 확인을 완료했다.
* `npx tsc --noEmit`은 기존 누락 모듈(`react-native`, `react-markdown`, `mediabunny`, i18next 등)과 기존 타입 오류로 실패했다. 변경한 파일에서 추가된 타입 오류는 보고되지 않았다.

## Decisions

* 초기 범위는 선수 데이터와 마르코프 계산이다. 리그·라인업 저장소와 로그인 흐름은 후속 범위로 둔다. 선수 검색의 기존 팀·리그 검색 결과는 호환 범위에 포함한다.
* 계획 범위에 포함된 프론트엔드 앱 코드를 `front/apps/`로 이동했다. Worker는 `backend/analysis`를 호출해 저장 전 편집 데이터도 사용자 기기에서 계산한다. 브라우저 전용 API와 UI 코드는 `backend/` 도메인 모듈에 넣지 않는다.
* 선수 데이터의 출처는 기존 Supabase다. 외부 사이트나 API 수집은 별도 요구사항으로 둔다.

## Pending

* API 호스팅 대상과 주소 설정(`VITE_PLAYERS_API_URL`)이 미정이다. 로컬 서버 엔트리포인트는 구현했으며 실제 배포 연동은 API 호스트 결정 후 확인해야 한다.

## Issues

* 선수 시즌 저장은 여러 쓰기 요청으로 나뉘므로 실패 시 시즌 데이터와 팀 연결이 일부만 반영될 수 있다. 원자적 저장은 DB 변경 승인 범위가 필요하다.
* GitHub Pages의 정적 프론트엔드와 별도로 선수 데이터 API 실행 환경이 필요하다. `VITE_PLAYERS_API_URL`에 배포 주소를 제공해야 한다.

## Change Log

* 2026-12-07: 백엔드·프론트엔드 분리 구조를 검토하고 구현 계획과 검증 기준을 수립했다. 소스 변경은 수행하지 않았다.
* 2026-12-07: 프론트엔드 기준 경로를 `front/`로 명시하고 코드 이동, 도구 설정, GitHub Pages 빌드 확인을 계획에 포함했다.
* 2026-12-07: 흡수 마르코프 계산을 백엔드 API 이전 대상에서 제외하고 Web Worker에서 사용자 기기로 실행하도록 계획을 변경했다.
* 2026-12-07: `backend/`를 UI 비종속 도메인 로직 계층으로 정의하고, 분석 모듈은 이곳에 두되 Worker 런타임 진입점은 브라우저 빌드 경계에 두도록 계획을 구체화했다.
* 2026-12-07: 프론트 앱 이동, 선수 API 어댑터·서버, 분석 Worker 연결을 구현하고 빌드 및 로컬 서버 실행을 확인했다. 실제 Supabase 통합 검증은 API 호스트와 외부 네트워크 접근이 없어 보류했다.

---

# 이전 작업 · 앱 셸 구조 정리

## Goal

* 현재 프로젝트를 상용 프로젝트의 구조처럼 리팩토링한다.

## Plan

* [x] 현재 엔트리포인트, 전역 스타일, 레거시 파일의 실제 연결 구조를 확정한다.
* [x] 앱 셸 전용 디렉터리로 엔트리포인트와 전역 스타일을 재배치한다.
* [x] 경로 별칭과 HTML 진입 구성을 새 구조에 맞게 정리한다.
* [x] 불필요해진 레거시 `src`/`style` 파일 잔재를 제거하거나 축소한다.
* [x] 빌드 1회로 구조 변경이 동작하는지 검증한다.

## Progress

* 현재 앱의 실동작 코드는 `@apps`, `@shared`, `@packages`에 집중되어 있고 `src`는 얇은 엔트리 레이어만 맡고 있다.
* 전역 CSS는 `index.html`이 `style/style.css`를 직접 참조하는 구조라 앱 코드와 자산 구조가 분리되어 있었다.
* 앱 엔트리포인트를 `@apps/app/main.tsx`로 이동하고 라우팅 셸을 `@apps/app/AppShell.tsx`로 분리했다.
* 전역 스타일을 `@apps/app/styles/global.css`로 옮기고 `index.html`의 직접 CSS 링크와 인라인 배경 스타일을 제거했다.
* 현재 구조와 맞지 않는 `src/common.js`, `src/markdown.js` 및 기존 `src` 엔트리 파일을 제거했다.
* `npm run build` 1회 실행 결과 성공했다.

## Decisions

* 기능 변경보다 구조 정리가 목적이므로, 이번 리팩토링은 엔트리포인트와 전역 스타일 계층을 상용 프로젝트 형태로 정리하는 데 집중한다.
* 공개 API, DB 스키마, 의존성은 변경하지 않는다.
* 현재 빌드 경로에 연결되지 않는 `style/` 하위 레거시 CSS는 추가 범위 확장 없이 우선 보존한다.

## Pending

* 연결되지 않은 `style/` 레거시 CSS 정리 여부는 별도 범위로 판단한다.

## Issues

* 없음

## Change Log

* 2026-06-25: Initial task created
* 2026-06-25: App analysis document added and build verification completed
* 2026-06-25: Data access layer split into repositories and facade retained
* 2026-06-25: Home page changed from full listing to recent-summary dashboard
* 2026-06-25: Second-phase cleanup completed with page model hooks and cache version/TTL
* 2026-06-25: Third-phase cleanup completed with lineup state simplification and route-level code splitting
* 2026-06-25: Started migration from separate edit pages to inline VisualizerList editing
* 2026-06-25: Completed inline editing migration and removed standalone edit pages
* 2026-06-25: Re-scoped editing flow to add-sheet-based editor tools
* 2026-06-25: Completed add-sheet-based editor tool migration and removed inline edit controls
* 2026-06-25: Enabled immediate lineup stat reflection before save
* 2026-06-25: Fixed stale player editor tool state so changes reflect immediately
* 2026-06-25: Fixed stale common visualizer props so player stat panels update immediately
* 2026-06-25: Split lineup editor into lineup info and player info flows
* 2026-06-25: Added initial Supabase seed migration for league/team/player data
* 2026-06-25: Rebuilt Supabase schema, security, and seed SQL from frontend-driven ERD
* 2026-06-25: Converted ERD document to Mermaid for VS Code preview
* 2026-06-25: Moved runner values into league/team seasons with explicit fallback design
* 2026-06-26: Updated app DB compatibility layer for redesigned Supabase schema
* 2026-06-26: Removed standalone login page route and kept modal-only login flow
* 2026-06-26: Removed duplicated title and nested box from login modal
* 2026-06-26: Added my analysis lists to account page with per-section limit
* 2026-06-26: Reordered account page so my analysis sections appear before account settings
* 2026-06-26: Split account page into analysis/settings subtabs
* 2026-06-26: Restyled account subtabs and content panel to align with VisualizerList branding
* 2026-06-26: Removed outer account page box so the page uses the full analysis-style width
* 2026-06-26: Removed account page header so the tab panel occupies the page body directly
* 2026-06-26: Matched account page flow to player analysis layout and expanded settings panel to full body height
* 2026-06-26: Switched account analysis tab to VisualizerList + panel-add flow for my-analysis lists
* 2026-06-26: Seeded default account analysis panel so VisualizerList add button is always accessible
* 2026-06-26: Stabilized account analysis panel definitions to match other VisualizerList-based analysis pages
* 2026-06-26: Unified the entire account page under VisualizerList panels including account settings
* 2026-06-26: Stabilized account panel option references to prevent VisualizerList empty-layout warnings and update loops
* 2026-06-26: Locked account settings panel removal while keeping it inside VisualizerList
* 2026-06-26: Unified global font declarations to Giants to remove nav/content font mismatch
* 2026-06-26: Synced LeaguePage tool initialization and runner stats persistence with current page architecture
* 2026-06-26: Removed legacy BottomSheet editing from league personal visualizer and wired it to panel-based editing
* 2026-06-26: Fixed LeagueSearchPage using outdated league code instead of current league id
* 2026-06-26: Applied fixed-choice SearchableSelect to player league linking and lineup player selection flows
* 2026-06-26: Fixed Modal runtime error caused by undefined translation helper
* 2026-06-26: Started commercial-style structure refactor for app shell, entrypoint, and global styles
* 2026-06-26: Moved app entrypoint and global styles into `@apps/app` and removed legacy `src` bootstrap files
