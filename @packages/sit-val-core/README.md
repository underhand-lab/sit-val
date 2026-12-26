# sit-val-core

흡수 마르코프 연쇄로 야구의 기대 득점을 계산하는 엔진. UI에 의존하지 않으며 Node와 브라우저에서 모두 쓸 수 있다.

## 설치

버전을 고정한 release tgz를 설치한다.

```sh
npm install https://github.com/underhand-lab/sit-val/releases/download/sit-val-core-v0.1.0/underhand-lab-sit-val-core-0.1.0.tgz
```

ES 모듈 전용이다. TypeScript에서는 `moduleResolution`을 `bundler`로 둔다.

## 사용 예

```ts
import {
  BatterStats, CpuMatrixCalculator, TransitionEngine,
  calculateBatterAbility, calculateLineupRE, calculateRE, type RunnerStats,
} from '@underhand-lab/sit-val-core';

const runner: RunnerStats = {
  passedball: 0.03,
  s_r1_r2_safe: 0.1, s_r1_r2_out: 0.03, s_r2_r3_safe: 0.004, s_r2_r3_out: 0.001,
  '1B_r2_home_safe': 0.4, '1B_r2_home_out': 0.05, '1B_r2_r3_safe': 0.55,
  '1B_r1_r3_safe': 0.3, '1B_r1_r3_out': 0.05, '1B_r1_r2_safe': 0.65,
  '2B_r1_home_safe': 0.7, '2B_r1_home_out': 0.05, '2B_r1_r3_safe': 0.25,
  fo_r3_home_safe: 0.85, fo_r3_home_out: 0.05, fo_r3_r3_safe: 0.1,
  go_r1_r2_out: 0.3, go_b_r1_out: 0.3,
};

const batter = calculateBatterAbility(new BatterStats({
  bb: 55, hbp: 7, '1B': 92, '2B': 31, '3B': 2, hr: 22, so: 110, go: 96, fo: 109, sf: 5, sh: 1,
}));
const calculator = new CpuMatrixCalculator();

// 24개 상황별 기대 득점
const league = await calculateRE(batter, runner, new TransitionEngine(), calculator);
console.log(league.R[0]); // 무사 주자 없음

// 9명 타순의 9이닝 기대 득점
const lineup = await calculateLineupRE(Array(9).fill(batter), runner, calculator);
console.log(lineup.total_re);
```

`runAnalysis`는 입력 검증, 개인별 주루, 타순 최적화까지 한 번에 처리한다. 실패하면 예외 대신 `{ id, error }`를 돌려준다.

타순 최적화(`optimize-lineup`)는 9! 타순 전체에서 기대 득점이 가장 높거나 낮은 타순을 찾는다(오차 1e-9점 이내). 몇 초가 걸리므로 브라우저에서는 Web Worker에서 실행한다.

RE24 배열의 순서는 `아웃 × 8 + 3루 × 4 + 2루 × 2 + 1루`이다. 주자가 있으면 1, 없으면 0이다.

## 입력 규칙

### 타격: 타석당 확률

원본 기록은 `calculateBatterAbility`로 바꾼다. 직접 만들 때도 같은 규칙을 따른다.

* 키는 `bb`, `1B`, `2B`, `3B`, `hr`, `so`, `go`, `fo`이고 합은 1이다.
* 사구(`hbp`)는 볼넷과 진루 결과가 같아 `bb`에 합친다.
* 희생번트(`sh`)는 모델에 없는 플레이라 분모에서 뺀다.
* 희생플라이(`sf`)는 뜬공 아웃(`fo`)에 이미 들어 있는 값이다. 따로 더하지 않는다.

### 주루: 상황별 확률

모든 값은 0과 1 사이다. 접미사 `safe`는 진루 성공, `out`은 아웃이다. `r1`, `r2`, `r3`은 각 루의 주자이고 `b`는 타자다.

| 키 | 의미 | 합 |
| --- | --- | --- |
| `passedball` | 주자가 있을 때 타석당 폭투·포일로 모든 주자가 한 루씩 진루할 확률 | |
| `s_r1_r2_safe`, `s_r1_r2_out` | 2루 도루 성공, 실패 | 1 이하. 나머지는 시도하지 않음 |
| `s_r2_r3_safe`, `s_r2_r3_out` | 3루 도루 성공, 실패 | 1 이하. 나머지는 시도하지 않음 |
| `1B_r2_home_safe`, `1B_r2_home_out`, `1B_r2_r3_safe` | 1루타 때 2루 주자의 득점, 홈에서 아웃, 3루 진루 | 1 |
| `1B_r1_r3_safe`, `1B_r1_r3_out`, `1B_r1_r2_safe` | 1루타 때 1루 주자의 3루 진루, 3루에서 아웃, 2루 진루(2루가 비었을 때만 적용) | 1 |
| `2B_r1_home_safe`, `2B_r1_home_out`, `2B_r1_r3_safe` | 2루타 때 1루 주자의 득점, 홈에서 아웃, 3루 진루 | 1 |
| `fo_r3_home_safe`, `fo_r3_home_out`, `fo_r3_r3_safe` | 2사 전 뜬공 때 3루 주자의 득점, 홈에서 아웃, 잔류 | 1 |
| `go_r1_r2_out`, `go_b_r1_out` | 2사 전 1루 주자가 있는 땅볼에서 1루 주자만 아웃, 타자만 아웃 | 1 이하. 나머지는 병살 |
| `go_r3_r3_safe`, `go_r3_home_out` | 2사 전 1루가 빈 땅볼에서 3루 주자 잔류(타자 아웃), 홈에서 아웃(타자 출루) | 1 이하. 나머지는 득점 |
| `go_loaded_home_out`, `go_loaded_home_dp` | 2사 전 만루 땅볼에서 홈 포스아웃만, 홈-1루 병살 | 1 이하. 나머지는 위의 1루 주자 땅볼 확률로 나눔 |

마지막 두 줄의 네 값은 생략할 수 있고 기본값은 0이다. 선수별 능력이 아니라 `passedball`처럼 리그 공통값이라 개인 주루 설정으로 바꿀 수 없다.

## WebGPU 계산기

브라우저 전용이라 진입점이 따로 있다. 32비트 실수를 쓰므로 CPU 계산과 값이 조금 다르다. 결과를 재현하려면 `CpuMatrixCalculator`를 쓴다.

```ts
import { ParallelGpuMatrixCalculator } from '@underhand-lab/sit-val-core/webgpu';

const calculator = await ParallelGpuMatrixCalculator.create();
```

## 개발

저장소 루트에서 `npm install`을 한 뒤 이 디렉터리에서 실행한다.

```sh
npm run build
npm test      # 빌드 결과가 test/baseline.json과 같은 값을 내는지 확인
```

앱은 배포된 tgz가 아니라 이 디렉터리의 소스를 직접 쓴다.

## 릴리스

1. `package.json`의 `version`을 올리고 커밋한다. 계산 결과가 달라지는 변경이면 `test/baseline.json`도 함께 갱신한다.
2. 같은 버전으로 `sit-val-core-v<버전>` 태그를 push한다.

```sh
git tag sit-val-core-v0.1.0
git push origin sit-val-core-v0.1.0
```

`release-sit-val-core.yml` 액션이 버전 일치, 빌드, 회귀 테스트를 확인하고 tgz를 GitHub Release에 올린다. 앱 배포 태그(`v*`)와는 서로 영향을 주지 않는다.
