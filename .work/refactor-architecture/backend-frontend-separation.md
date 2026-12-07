# Current Task

## Goal

* 단일 저장소에서 React/Vite 프론트엔드와 백엔드 API를 분리한다. 백엔드 하나가 선수 데이터와 흡수 마르코프 계산을 별도 모듈로 제공한다.

## Plan

* [ ] **프론트엔드 경로 및 호출 범위 확정** — `@apps`를 `front/`로 옮길 대상, 앱 진입점, 공용 패키지 경계를 확인하고 Vite·TypeScript·GitHub Pages 경로의 변경점을 정리한다. 선수 저장소의 상세·검색·목록·내 기록·팀별 선수·등록·저장·삭제 호출을 매핑한다. 선수·리그·라인업 분석의 대표 입력과 현행 응답을 확보하고, 초기 주루 값과 타순 적용 방식을 기록한다.
* [ ] **백엔드 진입점과 API 계약 구성** — `front/`를 프론트엔드 앱의 명시적 루트로 구성하고 `backend/`에 `players`, `analysis` 모듈을 둔다. 현재 `@apps`의 화면·앱 코드를 `front/` 아래로 이동하고 Vite·TypeScript 별칭과 빌드 입력을 갱신한다. 단일 TypeScript 서버를 기본안으로 삼고 선수 데이터와 타자·라인업 분석의 요청·응답 DTO, 오류 형식, API 주소를 정의한다. 로컬 연동과 배포 시 프론트엔드의 API 연결 방식을 정한다.
* [ ] **선수 데이터 이전** — `playerRepository`의 조회·검색·저장·삭제를 백엔드에 연결하고, 프론트엔드의 기존 호출 인터페이스는 API 어댑터로 유지한다. 요청별 사용자 인증 정보를 적용해 공개 조회와 본인 기록 권한을 검증한다. 선수 시즌과 팀 연결을 함께 저장하는 경로의 부분 실패를 검증하고, 원자적 저장에 DB 변경이 필요하면 변경안을 별도 승인 범위로 기록한다.
* [ ] **흡수 마르코프 계산 이전** — `@packages/sit-val`과 `calculateRE`·`calculateLineupRE`를 재사용한다. 타격·주루 입력과 타순을 검증하고 DB에 의존하지 않는 계산 API를 제공한다. RE24, 기대득점, 분산, 득점 확률 등 기존 화면이 사용하는 값과 배열 순서를 허용 오차 내에서 비교한다.
* [ ] **분석 화면 전환** — 선수·리그·라인업 모델 훅을 계산 API에 연결한다. 저장 전 편집값도 계산하고, 빠르게 연속으로 편집할 때 최신 입력의 응답만 표시한다. 로딩·오류·재시도와 편집 반영 시간을 확인한다.
* [ ] **통합 검증** — 이동 후 별칭과 정적 자산 경로를 확인하고 GitHub Pages용 프론트엔드 빌드 및 백엔드 실행을 확인한다. 공개 조회, 권한 있는 저장, 권한 없는 변경 거절, 기존 기록 호환, 대표 분석 결과, 저장 전 미리보기, 배포 환경 API 연결을 확인한다.

## Progress

* 선수 데이터 진입점은 현재 `@apps/services/db/playerRepository.ts`이며 `@apps/services/db.ts`가 기존 호출 인터페이스를 제공한다. 계획상 이를 `front/` 아래로 이동한다.
* 선수·리그·라인업 모델 훅이 현재 브라우저에서 동기 계산을 수행한다. README의 배포 대상은 GitHub Pages다.

## Decisions

* 초기 범위는 선수 데이터와 마르코프 계산이다. 리그·라인업 저장소와 로그인 흐름은 후속 범위로 둔다. 선수 검색의 기존 팀·리그 검색 결과는 호환 범위에 포함한다.
* 프론트엔드 폴더의 물리적 재배치는 별도 작업으로 둔다. 계산 서버는 저장 전 편집 데이터도 직접 입력받는다.
* 선수 데이터의 출처는 기존 Supabase다. 외부 사이트나 API 수집은 별도 요구사항으로 둔다.

## Pending

* 구현 착수. 백엔드 호스팅 대상은 미정이며 로컬 통합 검증과 독립적으로 결정할 수 있다.

## Issues

* 선수 시즌 저장은 현재 여러 쓰기 요청으로 나뉜다. 실패 시 팀 연결이 일부만 반영되는지 3단계에서 확인한다.
* GitHub Pages의 정적 프론트엔드와 별도로 API 실행 환경이 필요하다.

## Change Log

* 2026-12-07: 백엔드·프론트엔드 분리 구조를 검토하고 구현 계획과 검증 기준을 수립했다. 소스 변경은 수행하지 않았다.
* 2026-12-07: 프론트엔드 기준 경로를 `front/`로 명시하고 코드 이동, 도구 설정, GitHub Pages 빌드 확인을 계획에 포함했다.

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
