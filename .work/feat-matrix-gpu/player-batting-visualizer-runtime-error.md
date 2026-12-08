# Current Task

## Goal

* PlayerBattingVisualizer 렌더 오류를 수정한다.

## Plan

* [x] 오류와 최근 props 변경 확인
* [x] 누락된 props 바인딩 수정
* [x] 빌드로 확인하고 작업 기록 갱신

## Progress

* 확장된 함수 인자 타입에 leagueBasic이 추가됐지만 컴포넌트 매개변수에서 구조 분해되지 않아 ReferenceError가 발생하는 것을 확인했다.
* props 구조 분해를 수정했고 `npm run build`가 성공했다.

## Decisions

* leagueBasic을 props에서 구조 분해해 PlayerBasicVisualizer로 전달한다.

## Pending

* 없음

## Issues

* 없음

## Change Log

* 2026-12-08: 작업 문서 생성 및 원인 확인.
* 2026-12-08: leagueBasic props 구조 분해를 수정하고 빌드를 통과했다.
