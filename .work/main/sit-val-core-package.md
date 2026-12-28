# Current Task

## Goal

* UI 의존이 없는 계산 코드를 `@packages/sit-val-core`로 묶고, 전용 태그로 GitHub Release tgz를 배포한다.
* 계산 결과 숫자는 바뀌지 않아야 한다.

## Plan

* [x] 옮기기 전 코드로 회귀 기준값 생성
* [x] 계산 코드를 `@packages/sit-val-core`로 이동하고 앱 import 변경
* [x] `calculateBatterAbility`를 core로 옮기고 `BatterInput.getAbility()`도 사용
* [x] 패키지 빌드 설정, exports, 회귀 테스트 작성
* [x] 패키지 전용 릴리스 액션 추가
* [x] README 작성, 빌드·테스트·설치 검증

## Progress

* 계산 코드와 분석 코드를 `@packages/sit-val-core`로 옮기고 앱 import를 `@sit-val-core` alias로 바꿨다.
* 회귀 테스트 9개 통과. 이동 전 코드로 만든 기준값과 tgz를 별도 폴더에 설치해 계산한 값이 완전히 같다.
* 앱 빌드 통과. 새 타입 오류는 없고 기존 오류는 52개에서 32개로 줄었다.

## Decisions

* 사용자 결정: 패키지는 이 저장소에서 관리하고, 릴리스 태그와 액션을 앱과 분리한다. 전이 엔진은 최신(V4)만 배포한다.
* 이름은 GitHub 조직에 맞춰 `@underhand-lab/sit-val-core`, 태그는 `sit-val-core-v<버전>`으로 한다. 앱 배포 태그 `v*`와 겹치지 않는다.
* 앱은 tgz가 아니라 저장소 안의 소스를 alias로 직접 쓴다. 엔진과 앱을 함께 고칠 수 있다.
* WebGPU 계산기는 브라우저 전용이라 `/webgpu` 진입점으로 나눴다.
* `types/Database.ts`는 DB 저장 형식이라 앱에 남겼다.
* 결과 재현을 위해 패키지의 mathjs는 15.2.0으로 고정했다.
* 테스트 도구 의존성을 추가하지 않고 Node 내장 테스트로 빌드 결과물을 검사한다.
* WebGPU 코드의 기존 타입 오류가 선언 파일 생성을 막아 타입 선언을 추가하고 `mapAsync` 대기 구문을 나눴다. 계산 내용은 그대로다.

## Pending

* 커밋 후 사용자가 `sit-val-core-v0.1.0` 태그를 push하면 첫 릴리스가 만들어진다. 액션은 GitHub에서 아직 실행해 보지 않았다.

## Issues

* 쓰지 않던 전이 엔진 V1~V3 파일은 사용자 요청으로 삭제했다.
* 첫 패키지 빌드는 위 WebGPU 타입 오류로 실패했고, 한 번 수정한 뒤 통과했다.
* `@sit-val/types/BasicStats`를 가리키는 앱 import 2곳은 원래부터 없는 파일을 가리킨다(실제 위치는 `front/apps/types`). 범위 밖이라 고치지 않았다.

## Change Log

* 2026-12-26: 작업 문서 작성
* 2026-12-26: 패키지 분리, 릴리스 액션, README 작성 및 검증 완료
* 2026-12-26: 전이 엔진 V1~V3 삭제
* 2026-12-26: `sit-val-core-v0.1.1` 태그가 버전 수정 전 커밋(`7204d99`)을 가리켜 릴리스 실패. 태그를 `fe12717`로 옮겨 다시 push했고 릴리스 성공.
