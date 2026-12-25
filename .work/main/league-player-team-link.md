# Current Task

## Goal

* 리그 페이지 선수 표의 팀 이름을 누르면 해당 팀 페이지로 이동한다.

## Plan

* [x] 선수 데이터에 소속팀 id와 이름을 짝으로 추가
* [x] 선수 표의 팀 이름을 링크로 변경
* [x] 빌드

## Progress

* 구현 완료, 빌드 성공. 헤드리스 Chrome에서 이동을 확인했다.

## Decisions

* 팀 탭의 링크와 같은 경로와 색을 쓴다. 소속팀이 여럿이면 팀마다 따로 링크한다.
* 이름이 없는 팀이 있어도 어긋나지 않게 `yearlyTeamIds`와 `teamNames`의 순서에 의존하지 않는다.

## Pending

* 없음

## Issues

* 없음

## Change Log

* 2026-12-25: 구현
