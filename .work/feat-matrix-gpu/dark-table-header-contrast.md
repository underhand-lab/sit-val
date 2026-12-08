# Current Task

## Goal

* 다크 모드에서 표 선을 패널 배경보다 밝게 표시한다.

## Plan

* [x] 공통 다크 테마 표 색상 토큰 및 기존 머리글 색상 확인
* [x] 표 제목 배경을 원래대로 복구하고 전역 선 색을 테마 surface로 변경
* [x] 빌드 확인

## Progress

* 다크 테마 box 색을 원래 #212121로 복구했다.
* 표 머리글 배경은 기존 값으로 복구하고 전역 표 테두리에 `--panel-surface` 기반 색상을 적용했다.
* `npm run build` 성공.

## Decisions

* 표 선은 `--panel-border`를 통해 테마 surface 색상을 사용한다.

## Pending

* 없음

## Issues

* 없음

## Change Log

* 2026-12-08: 표 선 색으로 정정, 표 머리글 배경 복구 및 빌드 확인.
