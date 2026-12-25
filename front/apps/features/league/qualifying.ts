/** 입력 중인 값을 그대로 담는다. 비어 있으면 정하지 않은 것이다. */
export interface QualifyingInput {
  games: string;
  paPerGame: string;
}

export const EMPTY_QUALIFYING: QualifyingInput = { games: '', paPerGame: '' };

export interface QualifyingRule {
  games?: number | null;
  qualifiedPaPerGame?: number | null;
}

export const toQualifyingInput = ({ games, qualifiedPaPerGame }: QualifyingRule): QualifyingInput =>
  ({ games: games?.toString() ?? '', paPerGame: qualifiedPaPerGame?.toString() ?? '' });

const parse = (value: string) => value.trim() === '' ? null : Number(value);

export const toQualifyingRule = ({ games, paPerGame }: QualifyingInput) => ({ games: parse(games), qualifiedPaPerGame: parse(paPerGame) });

export function isQualifyingValid(input: QualifyingInput) {
  const { games, qualifiedPaPerGame } = toQualifyingRule(input);
  return (games === null || (Number.isInteger(games) && games > 0))
    && (qualifiedPaPerGame === null || (Number.isFinite(qualifiedPaPerGame) && qualifiedPaPerGame > 0));
}

/** 경기 수 × 경기당 타석에서 소수점을 버린 값. 둘 중 하나라도 없으면 규정 타석이 없다. */
export function calculateQualifiedPa({ games, qualifiedPaPerGame }: QualifyingRule): number | undefined {
  if (!games || !qualifiedPaPerGame || games < 0 || qualifiedPaPerGame < 0) return undefined;
  return Math.floor(games * qualifiedPaPerGame + 1e-9) || undefined;
}
