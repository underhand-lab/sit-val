# Current Task

## Goal

* 탭 줄 오른쪽 끝에서 활성 탭의 제목이 탭 배경과 같은 위치에서 가려지게 한다.

## Plan

* [x] 실제 화면에서 재현하고 원인 확인
* [x] 제목과 닫기 버튼을 배경과 같은 위치에서 가리기
* [x] 밝은 테마와 어두운 테마 화면 확인, 빌드

## Progress

* 리그 화면 360px 폭에서 활성 탭이 오른쪽 끝에 걸리는 위치별로 수정 전후를 비교했다.

## Decisions

* 앱은 `@packages/panel-layout` 소스가 아니라 설치된 `@underhand-lab/panel-layout` v0.1.1을 쓴다. v0.1.1은 배경만 자르고 제목은 자르지 않는다.
* 의존성을 바꾸지 않고 `global.css`에서 보완한다.

## Pending

* `@packages/panel-layout` 소스는 이미 제목까지 함께 자른다. 이 내용이 패키지로 배포되면 `global.css`의 보완 규칙을 지운다.

## Issues

* 없음

## Change Log

* 2026-12-25: 원인 확인 및 수정
