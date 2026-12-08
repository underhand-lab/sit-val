# Current Task

## Goal

* 분석 행렬 계산을 백엔드 교체 가능한 계산기 모듈로 분리하고 WebGPU 사용 가능 시 가속 경로를 제공하며 CPU fallback을 유지한다.

## Plan

* [x] 기존 실행 경로, 작업 계획, 기준 성능 확인
* [x] 행렬 계산기 인터페이스와 CPU 구현 분리
* [x] WebGPU 런타임 선택과 계산 실패 시 CPU fallback 연결
* [ ] WebGPU 장치 결과 정확도/성능 측정
* [x] 분석 계산 경로와 Worker 비동기 처리 연결
* [x] 프로덕션 빌드로 현재 변경 확인

## Progress

* 기존 CPU 기준값: RE 24상태 1.79ms, 라인업 216상태 70.81ms.
* `MatrixCalculator` 인터페이스와 mathjs 기반 `CpuMatrixCalculator` 추가.
* WebGPU inverse/multiply 초안 작성. 현재 분석과 연결하지 않았다.
* `runAnalysis`, RE/라인업 계산, MRP 행렬 계산, Worker 응답을 비동기로 전환했다. WebGPU가 초기화되면 해당 계산기를 사용하고 예외/계산 오류 응답 시 CPU로 전체 요청을 재시도한다.
* `npm run build` 성공.

## Decisions

* 기존 동기 공개 함수의 API를 보존하며 GPU를 연결하려면 Worker 전용 비동기 분석 진입점이 필요하다.
* 요청에 따라 WebGPU 초기화 성공 시 GPU 계산기를 선택한다. 현재 GPU inverse 커널은 단일 invocation 순차 Gauss-Jordan 방식이므로 GPU가 있어도 빨라진다고 보장할 수 없다.

## Pending

* 병렬성 있는 WebGPU 역산 설계 또는 검증된 WebGPU 라이브러리 선정
* 비동기 분석 경로 및 Worker에 calculator 연결
* GPU 지원/미지원 환경의 결과 일치와 성능 측정

## Issues

* WebGPU 장치에서 shader 실행, 수치 안정성, CPU 대비 성능을 검증하지 못했다. GPU가 있는 브라우저에서는 요청에 따라 GPU 경로를 우선 사용한다.

## Change Log

* 2026-12-08: 계산기 인터페이스/CPU 어댑터 및 WebGPU 초안 추가.
* 2026-12-08: 분석 계산을 비동기로 전환하고 WebGPU 우선 선택 및 CPU fallback을 Worker 경로에 연결. 빌드 성공.

## GPU 성능 측정 시도 (2026-12-08)

* Chrome 157 headless에서 로컬 Vite 페이지를 열고 Apple A18 Pro GPU(WebGPU/Metal)로 24x24 및 216x216 역산 CPU/GPU 비교를 시도했다.
* Chrome headless 프로세스가 시작 직후 exit code 134로 종료되어 WebGPU 실행 결과를 얻지 못했다.
* 임시 측정 HTML과 개발 서버는 정리했다. GPU 성능 숫자는 미측정 상태다.

## Chrome 종료 원인 진단 (2026-12-08)

* Chrome 157.0.8103.79의 macOS DiagnosticReport에서 `EXC_CRASH` / `SIGABRT` (`Abort trap: 6`)를 확인했다.
* faulting thread stack은 `___RegisterApplication` → `TransformProcessType` → `ChromeMain` 순서다. WebGPU/GPU 드라이버 프레임에서 종료된 기록은 아니다.
* GPU 플래그 사용 실행과 일반 `about:blank` headless 실행이 모두 같은 exit code 134로 종료되어, GPU 측정 실패 원인은 WebGPU 커널로 한정되지 않는다.
* 보고서가 보여주는 것은 Chrome의 macOS application registration 단계 abort까지다. 구체적으로 어떤 LaunchServices/프로세스 시작 조건이 이를 유발했는지는 보고서만으로 단정할 수 없다.

## Safari WebGPU 성능 측정 (2026-12-08)

* Chrome 측정 실패 후 Safari의 실제 UI에서 로컬 페이지를 실행해 WebGPU 어댑터가 활성 상태임을 확인했다(Apple A18 Pro 환경).
* 동일한 대각 우세 행렬 역산을 CPU(mathjs)와 WebGPU로 각각 1회 워밍업 후 3회 재고 중앙값을 비교했다.
* 24x24: CPU 1.00ms, GPU 9.00ms (GPU 약 9.0배 느림).
* 216x216: CPU 320.00ms, GPU 1657.00ms (GPU 약 5.2배 느림).
* 현재 GPU inverse 커널의 단일 invocation 순차 Gauss-Jordan 계산은 이 분석의 역산에 적합하지 않으며 이 환경에서 성능 이득이 없음을 확인했다. 요청된 GPU 우선 실행 정책은 유지하되, GPU를 사용하면 더 느려질 수 있다.
* 전체 분석 시간 비교는 이번 측정 범위에 포함하지 않았다. 임시 측정 페이지는 제거했다.
