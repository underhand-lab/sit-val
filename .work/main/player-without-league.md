# Current Task

## Goal

* 리그와 팀이 없는 선수 기록을 저장할 수 있게 한다. 사회인 야구처럼 리그 기록 없이 라인업부터 분석하는 경우를 지원한다.

## Plan

* [x] 리그가 필수인 곳 확인
* [x] `player_seasons.league_season_id`의 not null을 없애는 마이그레이션 작성
* [x] 저장할 때 리그를 요구하는 검사 제거
* [x] 라인업의 임시 선수를 KBO가 아니라 리그 없이 저장
* [x] 빌드와 저장 요청 확인

## Progress

* 구현 완료, 빌드 성공.
* 헤드리스 Chrome에서 쓰기 요청을 가로채, 새 선수 저장과 임시 선수 추가가 리그를 비워 보내는 것을 확인했다. 실제 DB에는 쓰지 않았다.
* 마이그레이션 SQL은 실행해 보지 않았다. 로컬에 Postgres가 없고 Docker가 꺼져 있다.

## Decisions

* 리그와 비교하는 지표는 리그를 연결하기 전까지 비워 둔다.
* 라인업에는 팀이, 팀에는 리그가 필요한 구조는 그대로 둔다.

## Pending

* 실제 DB에 `20261225020000_allow_player_season_without_league.sql` 적용. 적용 전에는 리그 없는 선수를 저장하면 DB 오류가 난다. 화면을 배포하기 전에 먼저 적용한다.
* `20261225010000_restrict_shared_table_writes.sql`의 적용 여부 확인. `db push`를 쓰면 적용하지 않은 파일이 함께 적용된다.

## Issues

* 없음

## Change Log

* 2026-12-25: 구현
