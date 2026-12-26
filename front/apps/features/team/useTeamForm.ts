import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { openLoginModal } from '../../services/authModal';
import { db } from '../../services/db';
import { isDraftPlayerId, saveDraftPlayers } from '../../services/draftPlayers';
import type { YearlyTeamRef } from '../../services/db/hierarchyRepository';
import type { NamedYearlyPlayer } from '../../services/db/playerDataProvider';
import { pendingEditTarget, savePendingEdit, takePendingEdit } from '../../services/pendingEdit';
import { recordAnalysisEdit } from '../../services/recentAnalysisEdits';
import { useUserId } from '../../services/useUserId';
import { teamPath } from '../hierarchy/trail';
import type { TeamOverview } from './loadTeam';

const PENDING_KEY = 'pending_team_edit';

interface TeamFormValue {
  name: string;
  /** 비어 있으면 연동한 리그가 없다. */
  yearlyLeagueId: string;
  /** 리그를 연동하면 리그의 연도를 쓴다. */
  year: number;
  roster: NamedYearlyPlayer[];
  isPrivate: boolean;
}

interface SaveOptions {
  /** 로그인하기 전에 함께 임시 저장할 것 */
  keep?: () => void;
  /** 라인업에서 능력을 고친 선수. 저장하지 않은 선수를 저장할 때 쓴다. */
  drafts?: NamedYearlyPlayer[];
  /** 팀을 저장한 뒤 함께 저장하고, 이동할 주소를 돌려준다. savedIds는 새로 저장한 선수의 id다. */
  finish?: (team: YearlyTeamRef, savedIds: Map<string, string>) => Promise<string>;
}

const EMPTY_FORM: TeamFormValue = { name: '', yearlyLeagueId: '', year: new Date().getFullYear(), roster: [], isPrivate: false };

const toForm = ({ ref, players }: TeamOverview): TeamFormValue => ({ name: ref.name, yearlyLeagueId: ref.yearlyLeagueId ?? '', year: ref.year, roster: players, isPrivate: Boolean(ref.securityLevel) });

const toComparable = ({ name, yearlyLeagueId, year, roster, isPrivate }: TeamFormValue) =>
  JSON.stringify([name, yearlyLeagueId, year, isPrivate, roster.map((player) => player.id).sort()]);

/** 편집 중인 팀. 탭을 옮겨도 입력이 남도록 화면에서 보관한다. */
export function useTeamForm(id: string | undefined, team: TeamOverview | null | undefined, onUpdated: () => void) {
  const navigate = useNavigate();
  const [value, setValue] = useState(EMPTY_FORM);
  const [isSaving, setIsSaving] = useState(false);
  const userId = useUserId();

  useEffect(() => {
    if (id && !team) return;
    const saved = team ? toForm(team) : EMPTY_FORM;
    let active = true;
    // 임시 저장은 한 번만 꺼낼 수 있으므로, 취소된 실행에서는 꺼내지 않는다.
    queueMicrotask(() => {
      if (active) setValue({ ...saved, ...takePendingEdit<TeamFormValue>(PENDING_KEY, pendingEditTarget(id, null)) });
    });
    return () => { active = false; };
  }, [id, team]);

  const save = useCallback(async ({ keep, drafts = [], finish }: SaveOptions = {}) => {
    setIsSaving(true);
    try {
      if (!await db.getCurrentUser()) {
        if (confirm('로그인이 필요한 기능입니다. 현재 내용을 임시 저장하고 로그인 모달을 여시겠습니까?')) {
          savePendingEdit(PENDING_KEY, pendingEditTarget(id, null), value);
          keep?.();
          openLoginModal();
        }
        return;
      }
      const unsaved = value.roster.filter((player) => isDraftPlayerId(player.id))
        .map((player) => drafts.find((draft) => draft.id === player.id) ?? player);
      const league = unsaved.length && value.yearlyLeagueId ? await db.getYearlyLeagueRef(value.yearlyLeagueId) : null;
      const savedIds = await saveDraftPlayers(unsaved, { year: league?.year ?? value.year, yearlyLeagueId: league?.id, isPrivate: value.isPrivate });
      const saved = await db.saveYearlyTeam({
        id, name: value.name.trim(), yearlyLeagueId: value.yearlyLeagueId, year: value.year, isPrivate: value.isPrivate, playerIds: value.roster.map((player) => savedIds.get(player.id) ?? player.id),
      });
      takePendingEdit(PENDING_KEY, pendingEditTarget(id, null));
      recordAnalysisEdit('/team', saved.id);
      if (saved.id === id) return onUpdated();
      const path = await finish?.(saved, savedIds).catch((error) => {
        alert(`팀은 저장했지만 라인업을 저장하지 못했습니다. ${error instanceof Error ? error.message : ''}`);
      });
      navigate(path ?? teamPath(saved.id));
    } catch (error) {
      alert(error instanceof Error ? error.message : '저장에 실패했습니다.');
    } finally {
      setIsSaving(false);
    }
  }, [id, navigate, onUpdated, value]);

  return useMemo(() => ({
    value, setValue, save,
    /** 새 팀이거나 내가 만든 팀일 때만 참. 확인 전에는 undefined */
    canEdit: !id || (userId === undefined || !team ? undefined : team.ref.creatorId === userId),
    canSave: !isSaving && Boolean(value.name.trim() && (value.yearlyLeagueId || value.year > 0)),
    /** 저장하지 않은 변경이 있으면 참 */
    isDirty: Boolean(team) && toComparable(value) !== toComparable(toForm(team!)),
  }), [id, isSaving, save, team, userId, value]);
}

export type TeamForm = ReturnType<typeof useTeamForm>;
