# Current Task

## Goal

* 리그 시즌이 지워져도 연결된 팀과 선수 기록은 남기고 연동만 푼다.

## Plan

* [x] 실제 DB의 외래 키 확인
* [x] 마이그레이션 작성과 메모리 Postgres 시험
* [x] 실제 DB에 적용하고 확인

## Progress

* `20261225065000_unlink_on_league_delete.sql`을 실제 DB에 적용했다. 두 외래 키가 `ON DELETE SET NULL`이고, 리그가 연결된 기록 수(팀 110, 선수 3169)는 그대로다.
* 삭제 동작은 메모리 Postgres에서만 시험했다. 실제 DB에서는 아무것도 지우지 않았다.

## Decisions

* `team_seasons`와 `player_seasons`의 `league_season_id`를 `on delete cascade`에서 `on delete set null`로 바꾼다.
* 등록 한도 마이그레이션(070000)과 따로 적용할 수 있도록 번호를 앞에 둔다.

## Pending

*

## Issues

* 팀 시즌을 API로 직접 지우면 그 팀을 쓰는 남의 라인업이, 선수 시즌을 직접 지우면 남의 타순이 함께 지워진다. 범위 밖이라 고치지 않았다.

## Change Log

* 2026-12-25: 작성, 시험, 실제 DB 적용
