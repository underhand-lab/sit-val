# Current Task

## Goal

* 태그를 손으로 만들지 않고, `main`의 `package.json` 버전을 기준으로 앱과 `sit-val-core`를 각각 릴리스한다.

## Plan

* [x] 루트 버전을 마지막 배포 태그(`0.1.1-rc-2`)와 맞춘다
* [x] 두 워크플로를 버전 확인 방식으로 바꾼다
* [x] README 릴리스 절차를 갱신한다
* [x] 워크플로 문법과 버전 확인 스크립트를 검증한다

## Progress

* 워크플로 YAML 파싱, 버전 확인 스크립트 로컬 실행(두 태그 모두 `release=false`), 앱 빌드 통과. GitHub Actions에서는 실행해 보지 않았다.

## Decisions

* 사용자 결정: `package.json`을 고치고, 두 워크플로의 실행 시점을 각 버전에 맞춘다.
* 앱 태그 `v<버전>`은 Pages 배포가 성공한 뒤 GitHub Release와 함께 만든다.
* 버전에 `-`가 있으면 앱 Release를 prerelease로 만든다. 배포는 그대로 한다.

## Pending

* 버전을 바꾸지 않은 병합과 버전을 올린 병합을 GitHub에서 확인한다.

## Issues

*

## Change Log

* 2026-12-28: 작업 문서 작성
