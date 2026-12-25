# Current Task

## Goal

* AGENTS.md의 지침을 공통 문서로 추출하고 에이전트별 지침서에서 링크

## Plan

* [x] 기존 지침 파일과 참조 현황 확인
* [x] 공통 규칙을 `.agents/RULES.md`로 추출
* [x] `AGENTS.md`, `CLAUDE.md`에서 공통 규칙 참조
* [x] 원문 보존과 링크 경로 확인

## Progress

* 공통 규칙이 기존 AGENTS.md 원문과 동일함을 확인

## Decisions

* 규칙 내용은 수정하지 않고 그대로 이동
* `CLAUDE.md`는 `@` import, `AGENTS.md`는 읽기 지시와 링크를 사용
* 문서만 변경하므로 빌드는 수행하지 않음

## Pending

* 없음

## Issues

* 공통 규칙 1절은 `.work/<브랜치명>/<작업명>.md`를, 2·3·8·9절은 `working.md`를 언급해 표현이 일치하지 않음 (범위 밖, 미수정)

## Change Log

* 2026-12-25: 공통 규칙 추출 및 에이전트별 링크 구성
