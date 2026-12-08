# Current Task

## Goal

* 전체 역행렬 대신 분석에 필요한 벡터와 행만 계산하도록 최적화하고 각 단계에서 기존 결과와 수치 오차를 비교한다.

## Plan

* [x] 현재 구현의 기본 RE/라인업 출력을 고정 기준값으로 보존하고 구간별 계측 기준을 만든다.
* [x] CPU 계산기를 분해 재사용형 선형 시스템 풀이로 변경하고 각 계산 단계의 수치 오차를 검증한다.
* [x] RE, 분산, 무득점 RE를 역행렬 없이 계산하도록 바꾸고 기존 출력과 비교한다.
* [x] RE 및 라인업 후속 분석에 필요한 N 행만 구하도록 바꾸고 기존 출력과 비교한다.
* [x] 기본 및 경계 입력의 전체 결과/성능을 검증하고 GPU 경로는 실측 기준에 따라 결정한다.

## Progress

* 앱 기본 입력과 CPU/GPU baseline 결과 비교 자료가 이전 작업 문서에 기록돼 있다.
* 기존 Worker 계산은 비동기화됐고 GPU inverse는 단일 invocation 순차 커널이다.
* CPU는 `I-Q`를 한 번 LU 분해하고 RE, 분산 RHS, 필요한 전치 시스템 RHS에 분해 결과를 재사용한다.
* full `N` 역행렬 대신 RE 시작 상태의 expected-visits 행 1개, 라인업의 inning-start 행 9개만 구한다.
* default 출력과 all-strikeout, runner max 경계 입력의 legacy inverse 결과를 비교했고 모든 수치가 절대 오차 1e-4 안에 들었다.
* 새 Node CPU 측정 중앙값(RE 0.76ms, 라인업 12.98ms)은 이전 CPU 측정치(RE 1.79ms, 라인업 70.81ms)보다 각각 약 2.4배, 5.5배 빨랐다.
* 측정된 GPU inverse는 CPU보다 느려 기본 런타임 계산기는 CPU로 선택한다. 병렬 GPU 커널은 전체 시간 이득을 입증하기 전 채택하지 않는다.
* `npm run build` 성공.

## Decisions

* 기존 CPU 계산 결과를 기준으로 결과 객체의 구조와 모든 숫자 필드를 비교한다.
* default/edge 비교는 동일 실행 환경에서 기존 inverse 방식과 새 LU solve 방식의 전체 result 객체를 대조한다.
* 기본 비교 허용 오차는 절대 1e-4, 상대 1e-5를 사용하고 값 누락, NaN/Infinity는 즉시 실패로 본다.
* 각 구현 단계의 비교가 실패하면 다음 단계로 넘어가지 않고 원인을 고쳐 다시 비교한다.
* 기존 GPU inverse 경로의 성능이 CPU보다 느린 것이 측정됐으므로 성능상 GPU 선택 여부는 전체 결과 검증과 전체 시간 측정 후 확정한다.

## Pending

* 전체 CPU/GPU 분석 시간을 동일 브라우저에서 직접 비교하는 측정은 미수행(현재 직접 inverse benchmark는 GPU 열세를 확인)

## Issues

* GPU 단독 역산은 Safari에서 측정했으나 최적화 후 RE/라인업 전체 요청의 GPU 경로 시간은 직접 측정하지 않았다. 현재 GPU 경로는 full inverse와 다수 readback을 포함하므로 CPU 기본 선택으로 둔다.

## Change Log

* 2026-12-08: 단계별 수치 검증을 포함한 최적화 구현 작업 생성.

## Stage Validation

* CPU LU `solve` / `solveTranspose`: 소형 행렬 검증 잔차 최대 8.9e-16.
* Stage 2 RE/variance/R_zero: default 전체 출력과 비교, max absolute error 3.55e-15 (RE), 2.58e-14 (lineup).
* Stage 3 selected expected-visits rows: 동일 비교 통과. RE runValue와 lineup PA/leadoff/total RE 포함 결과 필드 전부 유지.
* Boundary sets: deterministic all strikeouts + runner zero (error 0); 90% SO/10% 1B + runner probabilities all one (RE max error 1.42e-14, lineup max error 1.42e-13).
* Performance: prior CPU medians 1.79ms/70.81ms; new CPU medians 0.76ms/12.98ms. GPU inverse direct medians 9ms/1657ms vs CPU 1ms/320ms, therefore GPU not selected.
* Final verification: `npm run build` succeeded.
* 2026-12-08: all planned CPU optimization and numerical comparison stages complete; GPU backend remains unselected because measured slower.
