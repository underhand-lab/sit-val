# Current Task

## Goal

* playerRepository의 DB 접근을 공급자 어댑터로 분리해 호출부를 유지하며 다른 데이터베이스도 연결 가능하게 한다.

## Plan

* [ ] 현재 API 계약을 공급자 인터페이스와 Supabase 구현으로 분리한다.
* [ ] playerRepository에서 선택된 공급자를 호출하도록 변경한다.
* [ ] 기본 공급자 설정을 연결하고 빌드를 확인한다.

## Progress

* 현재 playerRepository가 HTTP API 중계에만 의존하고 있음을 확인했다.

## Decisions

* 기존 Supabase 서버 로직을 브라우저 공급자로 옮겨 기본 동작을 보존한다.
* 다른 DB는 동일 인터페이스의 어댑터를 등록해 연결할 수 있게 한다.

## Pending

* 없음.

## Issues

* 현재 기존 `backend/players` API 구현은 기본 호출 경로에서 더 이상 필요하지 않게 된다.

## Change Log

* 2026-12-08: 공급자 어댑터 분리 작업을 시작했다.
