# Current Task

## Goal
* 216상태 라인업에서 GPU 병렬 풀이와 CPU LU를 비교한다.

## Plan
* [x] 기존 계산기 인터페이스와 라인업 흐름 확인
* [x] GPU 병렬 LU 구현
* [x] 결과 오차 및 전체 분석 시간 비교
* [x] 빌드 확인 및 결과 기록

## Progress
* CPU LU를 기준으로 사용한다.

## Decisions
* 실험 계산기는 명시적으로 주입한다.

## Pending
* 현재 실행 경로는 CPU를 선택한다.

## Issues
* GPU LU는 피벗 행 교환을 생략한다. 풀이 잔차로 실패를 감지하며, 측정은 기본 입력을 사용했다.

## Change Log
* 2026-12-08: 작업 시작

## Result
* Safari Web Worker, Apple A18 Pro, 216상태 라인업. 워밍업 3회 후 교대 실행 5회. 분석 함수 전체를 측정했으며 Worker 왕복과 GPU 초기화는 제외했다.
* CPU LU 20ms 중앙값 (14–21ms), GPU 병렬 LU 66ms (64–68ms). GPU 초기화 395ms.
* 결과 451개 값의 최대 절대 오차 1.0491e-5. 기준 1e-4 통과.
* GPU는 피벗마다 행 갱신을 병렬 실행하고, 분해는 GPU에 유지하고 풀이 벡터만 읽는다. 분산의 행렬 벡터 곱과 잔차 검증은 CPU에서 수행한다.
* Vite 개발 서버에서 `/sit-val/.work/feat-matrix-gpu/bench/index.html`로 재실행할 수 있다.
* npm run build 성공.
