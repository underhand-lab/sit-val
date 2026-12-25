import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { openLoginModal } from '../../services/authModal';
import { db } from '../../services/db';
import type { NamedYearlyPlayer } from '../../services/db/playerDataProvider';
import { pendingEditTarget, savePendingEdit, takePendingEdit } from '../../services/pendingEdit';
import { recordAnalysisEdit } from '../../services/recentAnalysisEdits';
import { supabase } from '../../services/supabaseClient';
import { teamPath } from '../hierarchy/trail';
import type { TeamOverview } from './loadTeam';

const PENDING_KEY = 'pending_team_edit';

interface TeamFormValue {
  name: string;
  yearlyLeagueId: string;
  roster: NamedYearlyPlayer[];
}

const EMPTY_FORM: TeamFormValue = { name: '', yearlyLeagueId: '', roster: [] };

/** 편집 중인 팀. 탭을 옮겨도 입력이 남도록 화면에서 보관한다. */
export function useTeamForm(id: string | undefined, team: TeamOverview | null | undefined, onUpdated: () => void) {
  const navigate = useNavigate();
  const [value, setValue] = useState(EMPTY_FORM);
  const [isSaving, setIsSaving] = useState(false);
  const [userId, setUserId] = useState<string>();

  useEffect(() => {
    db.getCurrentUser().then((user) => setUserId(user?.id));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id));
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (id && !team) return;
    const saved = team ? { name: team.ref.name, yearlyLeagueId: team.ref.league.id, roster: team.players } : EMPTY_FORM;
    let active = true;
    // 임시 저장은 한 번만 꺼낼 수 있으므로, 취소된 실행에서는 꺼내지 않는다.
    queueMicrotask(() => {
      if (active) setValue(takePendingEdit<TeamFormValue>(PENDING_KEY, pendingEditTarget(id, null)) ?? saved);
    });
    return () => { active = false; };
  }, [id, team]);

  const save = useCallback(async () => {
    setIsSaving(true);
    try {
      if (!await db.getCurrentUser()) {
        if (confirm('로그인이 필요한 기능입니다. 현재 내용을 임시 저장하고 로그인 모달을 여시겠습니까?')) {
          savePendingEdit(PENDING_KEY, pendingEditTarget(id, null), value);
          openLoginModal();
        }
        return;
      }
      const saved = await db.saveYearlyTeam({
        id, name: value.name.trim(), yearlyLeagueId: value.yearlyLeagueId, playerIds: value.roster.map((player) => player.id),
      });
      takePendingEdit(PENDING_KEY, pendingEditTarget(id, null));
      recordAnalysisEdit('/team', saved.id);
      if (saved.id === id) onUpdated();
      else navigate(teamPath(saved.id));
    } catch (error) {
      alert(error instanceof Error ? error.message : '저장에 실패했습니다.');
    } finally {
      setIsSaving(false);
    }
  }, [id, navigate, onUpdated, value]);

  return useMemo(() => ({
    value, setValue, save,
    isFork: Boolean(team) && (!userId || team?.ref.creatorId !== userId),
    canSave: !isSaving && Boolean(value.name.trim() && value.yearlyLeagueId),
  }), [isSaving, save, team, userId, value]);
}

export type TeamForm = ReturnType<typeof useTeamForm>;
