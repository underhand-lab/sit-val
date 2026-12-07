# Current Task

## Goal

* 독립 패키지 `@packages/panel-layout`에 현재 프로젝트의 색 시스템을 주입한다.

## Plan

* [x] 패키지가 제공하는 색상·폰트 CSS 변수와 앱 토큰의 대응 관계 및 패널 사용처를 확인한다.
* [x] 앱 테마 변수를 패널 레이아웃 루트에 주입하고, 패키지 기본값과 CSS 폴백을 보존한다.
* [x] 패널 배경·표면·선택 탭·텍스트·강조색의 적용을 확인하고 프론트엔드 빌드로 검증한다.

## Progress

* 패키지는 `--panel-background`, `--panel-surface`, `--panel-box`, `--panel-text`, `--panel-primary`, `--panel-font` 변수를 지원한다.
* `@apps/app/AppShell.tsx`에서 UI 브리지의 `vars`를 CSS 변수로 전달한다. 배경은 `vars.background`, 표면은 `vars.surface`, 패널 콘텐츠/활성 탭은 `vars.box`, 텍스트는 `vars.text`, 강조는 `vars.primary`, 글꼴은 `vars.font`에 대응한다.
* `npm run build` 성공 (Vite 5.4.21, 1261 modules transformed).

## Decisions

* 테마 주입은 패키지 공개 CSS 커스텀 프로퍼티를 사용한다. 패키지는 독립적으로 기본 테마를 유지한다.
* 이 작업은 백엔드·프론트엔드 분리 계획과 별도로 관리한다.
* 패널 컨테이너 경계와 내부 카드 표면에 맞춰 앱 `vars.surface`와 `vars.box`를 각각 매핑한다.

## Pending

* 구현 및 프론트엔드 빌드 검증 완료.

## Issues

* 없음.

## Change Log

* 2026-12-07: 패널 레이아웃 테마 주입을 별도 작업 문서로 분리했다.
* 2026-12-07: AppShell 루트에 앱 테마 색상과 글꼴을 패널 CSS 변수로 전달했다.
* 2026-12-07: 프론트엔드 빌드 성공으로 변경을 검증했다.
