# Current Task

## Goal

* 앱에서 GitHub Release의 `@underhand-lab/panel-layout@0.1.1` 사용

## Plan

* [x] 패키지 메타데이터와 앱 사용처 확인
* [x] 의존성과 앱 import 전환
* [x] 빌드 검증 및 결과 기록

## Progress

* 시각화 컴포넌트와 레이아웃 훅에서 배포 패키지의 진입점을 사용하도록 전환

## Decisions

* cv-val과 동일한 GitHub Release의 0.1.1 tarball을 사용하고 peer dependency에 맞춰 React와 React DOM을 19로 올림

## Pending

* 없음

## Issues

* GitHub Packages 조회에 인증이 필요해 공개 Release tarball을 사용함. 설치 중 peer dependency 재해석 경고가 있었으나 npm ls에서 충돌 없이 공통 React 19.3.1 사용을 확인함.

* npm run build 및 git diff --check 통과

## Change Log

* 2026-12-16: 작업 문서 작성
* 2026-12-16: 패키지 전환 및 빌드 검증 완료
