# Current Task

## Goal
* 타격 능력 입력 중 편집기와 포커스를 유지한다.

## Plan
* [x] 편집기 재마운트 원인 확인
* [x] 고정된 편집기 컴포넌트와 실행 중 props 연결
* [x] 빌드 확인 및 기록

## Progress
* 선수와 리그 페이지가 입력 변경마다 편집기 타입을 다시 생성한다.

## Decisions
* 편집기의 현재 입력과 콜백은 실행 중에만 전달한다.

## Pending
* 브라우저 입력 재현은 미수행.

## Issues
* 없음

## Change Log
* 2026-12-08: 작업 시작
* 2026-12-08: 공용 타격 편집기를 연결했다. npm run build 및 git diff --check 통과.
