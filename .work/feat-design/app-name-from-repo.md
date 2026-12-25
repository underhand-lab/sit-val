# Current Task

## Goal

* 상단의 Sit-Val 표기를 지우고, 배포할 때 앱 이름을 GitHub 저장소 이름에서 가져온다.

## Plan

* [x] 상단바에서 이름 링크 제거
* [x] 접속 경로와 브라우저 탭 제목을 저장소 이름으로 설정
* [x] 저장소 이름을 바꾼 상황과 기본 상황으로 각각 빌드해 확인

## Progress

* `GITHUB_REPOSITORY`를 다른 이름으로 준 빌드와 주지 않은 빌드에서 경로와 제목을 확인했다. 실제 배포로는 확인하지 않았다.

## Decisions

* GitHub Actions가 기본으로 주는 `GITHUB_REPOSITORY`를 `vite.config.ts`에서 읽는다. 값이 없으면 `sit-val`을 쓴다. 배포 설정 파일은 바꾸지 않는다.
* 브라우저 저장소 키(`sit-val:`)는 바꾸지 않는다. 바꾸면 사용자의 최근 편집 기록 등이 사라진다.

## Pending

* 없음

## Issues

* 상단 이름이 홈으로 가는 유일한 링크였다. 이제 홈은 주소로만 갈 수 있다.

## Change Log

* 2026-12-25: 구현 및 빌드 확인
