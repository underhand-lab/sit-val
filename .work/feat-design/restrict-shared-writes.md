# Current Task

## Goal

* 공용 데이터의 수정·삭제 권한을 제한하는 마이그레이션 파일을 작성한다. 실제 DB에는 적용하지 않는다.

## Plan

* [x] 앱·API 서버의 쓰기와 실제 DB의 참조 확인
* [x] 마이그레이션 작성
* [x] 이름 변경 로직을 새 권한에 맞춤
* [x] 임시 Postgres와 빌드 검증
* [x] 결과 기록

## Progress

* PGlite에서 전체 마이그레이션 실행 후 권한 시나리오를 모두 통과했다. 앱 빌드 성공, 새 타입 오류 없음.

## Decisions

* `leagues`, `teams`는 앱이 쓰지 않고 작성자 컬럼도 없으므로 앱 사용자에게 읽기만 허용한다. 같은 DB를 쓰는 gamebook 앱도 편집하지 않는다(사용자 확인).
* `players`에 `creator_id`를 추가하고 작성자만 이름을 바꾸게 한다. 삭제는 다른 사용자의 시즌 기록까지 지우므로 허용하지 않는다.
* `player_team_seasons`, `lineup_slots`는 상위 시즌 기록·라인업의 작성자만 쓴다.
* 남이 만든 선수의 이름을 바꾸면 새 선수로 분리한다. `creator_id` 컬럼이 없는 적용 전 DB에서도 동작한다.

## Pending

* `20261225010000_restrict_shared_table_writes.sql`의 실제 DB 적용(미적용). 앱과 API 서버를 먼저 배포한다.

## Issues (범위 밖, 미수정)

* 실제 DB의 `leagues`(`country`, `slug`, `sport_id`)와 `teams`(`league_id`, `short_name`, `slug`, `sport_id`)에 저장소 마이그레이션에 없는 컬럼이 있다.
* 사용자가 자기 리그 시즌을 지우면, 그 리그에 연동한 다른 사용자의 선수 기록도 함께 삭제된다. 선수 기록과 라인업 타순도 같은 구조다. 현재 화면에는 삭제 버튼이 없다.

## Change Log

* 2026-12-25: 마이그레이션 작성 및 검증.
* 2026-12-25: gamebook이 편집하지 않음을 확인해 읽기 전용 정책을 유지.
