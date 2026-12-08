# Current Task

## Goal

* 선수 기본 지표와 연결 리그 평균 비교 색상을 올바르게 표시한다.

## Plan

* [x] 리그 평균 통계 계산 입력 확인
* [x] PA 계산이 반영되도록 비교값 생성 수정
* [x] 빌드로 확인하고 기록 갱신

## Progress

* 연결 리그 원시 stats에는 계산형 pa 값이 없어 기본 통계 함수가 NaN 비율을 만들 수 있음을 확인했다.
* `PlayerInfoPage`에서 리그 stats를 `BatterStats`로 감싼 뒤 기본 통계를 계산하도록 수정했다.
* `npm run build` 성공.

## Decisions

* 리그 raw stats를 BatterStats로 감싸 pa getter가 계산되도록 한다.

## Pending

* 없음

## Issues

* 없음

## Change Log

* 2026-12-08: 작업 문서 생성 및 NaN 비교 원인 확인.
* 2026-12-08: 계산형 PA를 반영해 리그 평균을 계산하고 빌드를 통과했다.
