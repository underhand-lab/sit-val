import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

const PARAM = 'lineup';

/** 팀 화면에서 볼 라인업. 주소에 담아 새로고침해도 유지한다. */
export function useTeamLineupParam() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectLineup = useCallback((lineupId: string) => setSearchParams((previous) => {
    const next = new URLSearchParams(previous);
    next.set(PARAM, lineupId);
    return next;
  }, { replace: true }), [setSearchParams]);
  return { lineupId: searchParams.get(PARAM), selectLineup };
}
