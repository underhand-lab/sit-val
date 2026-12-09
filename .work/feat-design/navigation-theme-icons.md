# Current Task

## Goal

* 상단 우측에 라이트/다크 모드 전환 버튼을 추가하고 로그인 및 테마 버튼을 SVG 아이콘만으로 표시한다.

## Plan

* [x] Step 1: 네비게이션 구조와 기존 테마 유틸리티 확인
* [x] Step 2: 로그인·계정 아이콘 및 테마 토글 구현
* [x] Step 3: 우상단 배치와 접근성 이름 확인
* [x] Step 4: 빌드 확인 및 작업 기록 갱신

## Progress

* 기존 `getSystemTheme`, `setThemeMode`를 사용해 저장된 모드 상태를 초기화하고 토글한다.
* 로그인 또는 계정 링크는 사람 아이콘으로 표시하며 접근 가능한 이름은 aria-label과 title에 둔다.
* `npm run build` 성공.

## Decisions

* 테마 선택은 기존 저장 방식에 따라 유지한다.
* 로그인/계정은 우상단 네비게이션 아이템에서 아이콘으로 표현하고, 모드 버튼은 우측 끝에 둔다.

## Pending

* 없음

## Issues

* 없음

## Change Log

* 2026-12-09: Initial task created

* 2026-12-09: 우상단 테마 토글과 로그인/계정 SVG 아이콘 구현, 빌드 확인

## Follow-up

* 라이트 모드 토글만으로 React가 재렌더되지 않아 AppShell 배경이 갱신되지 않는 문제를 수정했다. 전환 시 AppShell을 갱신하고 html/body/#root 배경도 동기화한다.
* 네비게이션 전경색을 테마 텍스트 색으로 연결했다.
* `npm run build` 성공.

* 2026-12-09: 라이트 모드 전체 배경 반영 누락 수정

## Follow-up 2

* 패널 내부에서 참조하는 `--panel-*` 테마 토큰을 documentElement에 동기화해 화면 전체에서 업데이트되도록 했다.
* `npm run build` 성공.

* 2026-12-09: 패널 테마 토큰 동기화 보강
