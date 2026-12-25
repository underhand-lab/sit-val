import { useCallback, useMemo, useState, type MouseEvent } from 'react';
import type { Crumb } from '../hierarchy/trail';
import { useTrail } from '../hierarchy/useTrail';

type PickerState = { kind: 'league' | 'team'; left: number };

/** 선수의 상위 경로. 비어 있는 리그와 팀은 눌러서 고르는 항목으로 채운다. */
export function usePlayerTrail({ yearlyLeagueId, yearlyTeamId, isNew }: { yearlyLeagueId?: string; yearlyTeamId?: string; isNew: boolean }) {
  const { trail: known, isLoading } = useTrail(yearlyLeagueId, yearlyTeamId);
  const [picker, setPicker] = useState<PickerState | null>(null);
  const closePicker = useCallback(() => setPicker(null), []);

  const trail = useMemo<Crumb[]>(() => {
    if (known.length === 0 && (yearlyLeagueId || yearlyTeamId)) return known;
    const pick = (kind: PickerState['kind'], label: string): Crumb => ({
      label, onSelect: (event: MouseEvent<HTMLElement>) => setPicker({ kind, left: event.currentTarget.getBoundingClientRect().left }),
    });
    const league = known.find(({ target }) => target?.kind === '리그');
    const team = known.find(({ target }) => target?.kind === '팀');
    // 저장 전에는 이동하면 입력한 내용이 사라지므로, 고른 항목도 다시 고르는 버튼으로 둔다.
    return [
      league && !isNew ? league : pick('league', league?.label ?? '리그 선택'),
      team && !isNew ? team : pick('team', team?.label ?? '팀 선택'),
    ];
  }, [isNew, known, yearlyLeagueId, yearlyTeamId]);

  return { trail, isLoading, isClassified: known.length > 0, picker, closePicker };
}
