import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

const PLAYER_PARAM = 'peek';
const TEAM_PARAM = 'peekTeam';

/** 열린 선수를 주소에 담는다. 뒤로 가기로 닫히고, 열린 채로 다른 선수를 고르면 기록을 쌓지 않는다. */
export function usePlayerPeek() {
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const playerId = params.get(PLAYER_PARAM);
  const openedHere = Boolean(location.state?.peekOpened);

  const open = useCallback((id: string, teamId?: string) => {
    const next = new URLSearchParams(location.search);
    next.set(PLAYER_PARAM, id);
    if (teamId) next.set(TEAM_PARAM, teamId);
    else next.delete(TEAM_PARAM);
    navigate({ search: `?${next}` }, { replace: Boolean(playerId), state: { peekOpened: !playerId || openedHere } });
  }, [location.search, navigate, openedHere, playerId]);

  const close = useCallback(() => {
    if (openedHere) {
      navigate(-1);
      return;
    }
    const next = new URLSearchParams(location.search);
    next.delete(PLAYER_PARAM);
    next.delete(TEAM_PARAM);
    navigate({ search: `?${next}` }, { replace: true });
  }, [location.search, navigate, openedHere]);

  return { playerId, teamId: params.get(TEAM_PARAM), open, close };
}
