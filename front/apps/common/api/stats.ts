import { BatterStatsData } from '@sit-val/types/BatterStats';

/**
 * 원본 타격 스탯을 기반으로 타석당 발생 확률(Ability)을 계산합니다.
 * 사구는 볼넷과 진루 결과가 같아 bb에 합친다. 희생번트는 모델에 없는 플레이라 분모에서도 제외한다.
 * 희생플라이(sf)는 뜬공 아웃(fo)에 포함된 값이다.
 */
export const calculateBatterAbility = (rawStats: BatterStatsData) => {
  const hits = (rawStats['1B'] || 0) + (rawStats['2B'] || 0) + (rawStats['3B'] || 0) + (rawStats.hr || 0);
  const calculatedPa = hits + (rawStats.so || 0) + (rawStats.go || 0) + (rawStats.fo || 0) + 
                       (rawStats.bb || 0) + (rawStats.hbp || 0) + (rawStats.sh || 0);
  const pa = Math.max(1, rawStats.pa || calculatedPa);
  
  const modeledPa = Math.max(1, pa - (rawStats.sh || 0));
  const getRate = (val: number | undefined) => (val || 0) / modeledPa;

  return {
    '1B': getRate(rawStats['1B']), '2B': getRate(rawStats['2B']),
    '3B': getRate(rawStats['3B']), hr: getRate(rawStats.hr),
    bb: getRate((rawStats.bb || 0) + (rawStats.hbp || 0)), so: getRate(rawStats.so),
    go: getRate(rawStats.go), fo: getRate(rawStats.fo),
    pa,
  };
};