import { recordAnalysisEdit } from '../../services/recentAnalysisEdits';
import { pendingEditTarget, readPendingEdit, savePendingEdit, takePendingEdit } from '../../services/pendingEdit';
import { createPlaceholderPlayerId, isLineupPlayerId } from '../../services/lineupPlayerId';
import { isDraftPlayerId, saveDraftPlayers } from '../../services/draftPlayers';
import { BatterStats } from '@sit-val-core/types/BatterStats';
import { YearlyPlayer } from '@packages/sit-val/types/Database';
import { RunnerStats } from '@sit-val-core/types/RunnerStats';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { calculateBasicStats } from '@front/apps/common/api/baseball';
import { calculateBatterAbility } from '@sit-val-core/lib/batter-ability';
import { useAnalysis } from './useAnalysis';
import type { LineupCalculationResult } from '@sit-val-core/analysis';
import { openLoginModal } from '@front/apps/services/authModal';
import { DEFAULT_COMMON_RUNNER, findRunnerStatsError, type CommonRunner } from '@front/apps/services/commonRunnerStats';
import { db } from '@front/apps/services/db';
import { BasicStats } from '@front/apps/types/BasicStats';
import { useNavigate } from 'react-router-dom';
import { createPageTool, identifyInitialTools, type PageToolOption } from '@front/apps/pages/types/pageTools';

import type { IndividualRunnerStats } from '@sit-val-core/types/IndividualRunnerStats';
import { checkRunnerProfile } from '../../features/player/playerRunnerProfiles';

export interface LineupPlayerDisplay extends YearlyPlayer {
  name: string;
  leagueName?: string;
}

/** 저장하지 않은 채로 분석을 시작할 라인업 */
export interface LineupDraft extends CommonRunner {
  name: string;
  year: number;
  /** 저장하지 않은 팀이면 없다. */
  yearlyTeamId?: string;
  playerIds: string[];
  players: LineupPlayerDisplay[];
}

interface PendingLineupEdit {
  lineupOrder: string[];
  baseRunner: CommonRunner;
  runnerOverrides: Partial<RunnerStats>;
  lineupName: string;
  selectedYear: number;
  yearlyTeamId?: string;
  /** 아직 저장하지 않은 선수 */
  draftPlayers?: LineupPlayerDisplay[];
}

export const INITIAL_YEAR = 2024;
export const INITIAL_LINEUP_NAME = '새 라인업';

export type LineupVizData = [LineupCalculationResult, BasicStats, YearlyPlayer['stats']] | null;

/** 이전 버전의 캐시에는 출처가 없다. */
const toCommonRunner = ({ runnerStats, runnerSources }: CommonRunner): CommonRunner => ({ runnerStats, runnerSources: runnerSources ?? [] });

function createPlaceholderPlayer(pageId: string | undefined, slot: number, year: number): LineupPlayerDisplay {
  return {
    id: createPlaceholderPlayerId(pageId, slot),
    playerId: `temp-player-${slot}`,
    name: '선수 미지정',
    year,
    yearlyTeamIds: [],
    stats: { '1B': 0, '2B': 0, '3B': 0, hr: 0, bb: 0, so: 0, go: 0, fo: 0, sf: 0, sh: 0, hbp: 0, r: 0, rbi: 0 },
    creatorId: 'unknown',
  };
}

async function loadLineupPlayers(playerIds: string[]): Promise<LineupPlayerDisplay[]> {
  const ids = [...new Set(playerIds.filter((id) => isLineupPlayerId(id) && !isDraftPlayerId(id)))];
  const players = await Promise.all(ids.map((playerId) => db.getYearlyPlayerById(playerId)));
  return players.filter((player): player is NonNullable<typeof player> => player !== null);
}

/** revision을 바꾸면 저장된 라인업을 다시 불러온다. */
export function useLineupPageModel(id: string | undefined, fromId: string | null, initialTools: PageToolOption[], draft?: LineupDraft, revision = 0) {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [activeTools, setActiveTools] = useState<PageToolOption[]>(() => identifyInitialTools(initialTools));
  const [availablePlayers, setAvailablePlayers] = useState<LineupPlayerDisplay[]>(db.getSyncCache<LineupPlayerDisplay[]>('allYearlyPlayersWithNames') || []);
  const [currentLineupPlayers, setCurrentLineupPlayers] = useState<LineupPlayerDisplay[]>([]);
  const [lineupOrder, setLineupOrder] = useState<string[]>([]);
  const [lineupName, setLineupName] = useState(INITIAL_LINEUP_NAME);
  const [selectedYear, setSelectedYear] = useState(INITIAL_YEAR);
  const [yearlyTeamId, setYearlyTeamId] = useState<string>();
  const teamRequest = useRef(0);
  const [isEditMode, setIsEditMode] = useState(false);
  const [baseRunner, setBaseRunner] = useState<CommonRunner>(DEFAULT_COMMON_RUNNER);
  const [runnerOverrides, setRunnerOverrides] = useState<Partial<RunnerStats>>({});
  const [runnerProfiles, setRunnerProfiles] = useState<Record<string, IndividualRunnerStats>>({});
  const [isToolMenuOpen, setIsToolMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;
    teamRequest.current += 1;
    const fetchData = async () => {
      const targetId = draft ? null : id === 'new' ? fromId : id;
      if (!id) return;

      const cached = targetId ? db.getSyncCache<CommonRunner & { playerIds: string[]; name: string; year: number }>(`yearlyLineup_${targetId}`) : null;
      const cachedPlayers = db.getSyncCache<LineupPlayerDisplay[]>('allYearlyPlayersWithNames') || [];
      const hasCachedPlayers = cached?.playerIds.filter(isLineupPlayerId)
        .every((playerId) => cachedPlayers.some((player) => player.id === playerId));
      if (cached && hasCachedPlayers) {
        setAvailablePlayers(cachedPlayers);
        setLineupOrder(cached.playerIds);
        setBaseRunner(toCommonRunner(cached));
        setLineupName(cached.name);
        setSelectedYear(cached.year);
        setIsLoading(false);
      } else {
        setIsLoading(true);
        setLineupOrder([]);
        setBaseRunner(DEFAULT_COMMON_RUNNER);
        setLineupName(INITIAL_LINEUP_NAME);
        setSelectedYear(INITIAL_YEAR);
      }

      const data = draft ?? (targetId ? await db.getYearlyLineupById(targetId) : null);
      if (!active) return;
      setYearlyTeamId(id === 'new' && !draft ? undefined : data?.yearlyTeamId);
      const pendingData = readPendingEdit<PendingLineupEdit>('pending_lineup_edit', pendingEditTarget(id, fromId));
      const lineupPlayers = draft && !pendingData ? draft.players
        : [...await loadLineupPlayers(pendingData?.lineupOrder ?? data?.playerIds ?? []), ...pendingData?.draftPlayers ?? []];
      if (!active) return;
      setAvailablePlayers((previous) => {
        const loadedIds = new Set(lineupPlayers.map((player) => player.id));
        return [...previous.filter((player) => !loadedIds.has(player.id)), ...lineupPlayers];
      });
      if (data) {
        setLineupOrder(data.playerIds);
        setBaseRunner(toCommonRunner(data));
        setLineupName(data.name);
        setSelectedYear(data.year);
      }
      setIsEditMode(id === 'new' && !draft);

      if (pendingData) {
        takePendingEdit('pending_lineup_edit', pendingEditTarget(id, fromId));
        setLineupOrder(pendingData.lineupOrder);
        if (pendingData.baseRunner) setBaseRunner(pendingData.baseRunner);
        setRunnerOverrides(pendingData.runnerOverrides ?? {});
        setLineupName(pendingData.lineupName);
        setSelectedYear(pendingData.selectedYear);
        if (pendingData.yearlyTeamId) setYearlyTeamId(pendingData.yearlyTeamId);
      }
      setIsLoading(false);
    };

    setRunnerProfiles({});
    setRunnerOverrides({});
    fetchData();
    return () => { active = false; };
  }, [draft, fromId, id, revision]);

  /** 저장하지 않은 라인업의 팀을 정하고 그 팀의 주루값과 연도를 쓴다. */
  const selectTeam = useCallback(async (team: { id: string; year: number }) => {
    const request = ++teamRequest.current;
    setYearlyTeamId(team.id);
    try {
      const commonRunner = await db.getTeamCommonRunner(team.id);
      if (request !== teamRequest.current) return;
      setBaseRunner(commonRunner);
      setSelectedYear(team.year);
    } catch (error) {
      if (request !== teamRequest.current) return;
      setYearlyTeamId(undefined);
      alert(error instanceof Error ? error.message : '팀의 주루값을 불러오지 못했습니다.');
    }
  }, []);

  const runnerOverrideError = useMemo(() => findRunnerStatsError(baseRunner.runnerStats, { ...baseRunner.runnerStats, ...runnerOverrides }), [baseRunner, runnerOverrides]);
  /** 바꾼 값이 올바르지 않으면 기준값으로 분석한다. */
  const lineupRunnerStats = useMemo<RunnerStats>(
    () => runnerOverrideError ? baseRunner.runnerStats : { ...baseRunner.runnerStats, ...runnerOverrides },
    [baseRunner, runnerOverrideError, runnerOverrides],
  );
  const commonRunner = useMemo(() => ({
    base: baseRunner, overrides: runnerOverrides, setOverrides: setRunnerOverrides, error: runnerOverrideError,
  }), [baseRunner, runnerOverrideError, runnerOverrides]);

  const syncedLineupPlayers = useMemo(() => {
    if (isLoading) return [];

    return Array.from({ length: 9 }, (_, index) => {
      const yearlyPlayerId = lineupOrder[index];
      const player = yearlyPlayerId ? availablePlayers.find((candidate) => candidate.id === yearlyPlayerId) : undefined;
      return player || createPlaceholderPlayer(id, index + 1, selectedYear);
    });
  }, [availablePlayers, id, isLoading, lineupOrder, selectedYear]);

  const normalizedLineupOrder = useMemo(() => {
    return syncedLineupPlayers.map((player) => player.id);
  }, [syncedLineupPlayers]);

  useEffect(() => {
    setCurrentLineupPlayers(syncedLineupPlayers);
  }, [syncedLineupPlayers]);

  useEffect(() => {
    if (!isLoading && JSON.stringify(lineupOrder) !== JSON.stringify(normalizedLineupOrder)) {
      setLineupOrder(normalizedLineupOrder);
    }
  }, [isLoading, lineupOrder, normalizedLineupOrder]);

  const lineupInputs = useMemo(() => {
    if (normalizedLineupOrder.length !== 9) return null;
    const playerStatsList = normalizedLineupOrder
      .map((playerId) => currentLineupPlayers.find((player) => player.id === playerId)?.stats)
      .filter((stats): stats is YearlyPlayer['stats'] => stats !== undefined);
    if (playerStatsList.length !== 9) return null;
    const abilities = playerStatsList.map((stats) => calculateBatterAbility(new BatterStats(stats)));
    const teamStats = playerStatsList.reduce((acc, stats) => ({
      '1B': acc['1B'] + (stats['1B'] || 0), '2B': acc['2B'] + (stats['2B'] || 0), '3B': acc['3B'] + (stats['3B'] || 0),
      hr: acc.hr + (stats.hr || 0), bb: acc.bb + (stats.bb || 0), so: acc.so + (stats.so || 0),
      go: acc.go + (stats.go || 0), fo: acc.fo + (stats.fo || 0), sf: acc.sf + (stats.sf || 0),
      sh: acc.sh + (stats.sh || 0), hbp: acc.hbp + (stats.hbp || 0),
    }), { '1B': 0, '2B': 0, '3B': 0, hr: 0, bb: 0, so: 0, go: 0, fo: 0, sf: 0, sh: 0, hbp: 0 });
    return { abilities, teamStats };
  }, [currentLineupPlayers, normalizedLineupOrder]);

  const runnerProfileError = useMemo(() => currentLineupPlayers.flatMap((player, index) => {
    const { error } = checkRunnerProfile(player, runnerProfiles[player.id], lineupRunnerStats);
    return error ? [`${index + 1}번 ${player.name}: ${error}`] : [];
  })[0] ?? '', [currentLineupPlayers, lineupRunnerStats, runnerProfiles]);

  const analysisInput = useMemo(() => {
    if (!lineupInputs) return null;
    const individualRunnerStats = normalizedLineupOrder.map(playerId => {
      const player = currentLineupPlayers.find(candidate => candidate.id === playerId);
      return checkRunnerProfile(player, runnerProfiles[playerId], lineupRunnerStats).applied;
    });
    return {
      teamStats: lineupInputs.teamStats,
      request: { individualRunnerStats, type: 'calculate-lineup-re' as const, lineupAbilities: lineupInputs.abilities, runnerAbility: lineupRunnerStats },
    };
  }, [currentLineupPlayers, lineupInputs, lineupRunnerStats, normalizedLineupOrder, runnerProfiles]);
  const { settled, isLoading: isCalculating, error: analysisError } = useAnalysis<LineupCalculationResult, NonNullable<typeof analysisInput>>(analysisInput);
  const isAnalysisLoading = !analysisInput || isCalculating;

  const vizData = useMemo<LineupVizData>(() => {
    if (!settled?.result) return null;
    const { teamStats } = settled.input;
    return [settled.result, calculateBasicStats(new BatterStats(teamStats)), teamStats];
  }, [settled]);

  const addTool = useCallback((option: PageToolOption) => {
    const tool = createPageTool(option);
    setActiveTools((prev) => [...prev, tool]);
    setIsToolMenuOpen(false);
  }, []);

  /** 타순에 있는 저장하지 않은 선수. 고친 주루 능력도 담는다. */
  const collectDrafts = useCallback(() => availablePlayers
    .filter(({ id: playerId }) => isDraftPlayerId(playerId) && lineupOrder.includes(playerId))
    .map((player) => ({ ...player, runnerStats: runnerProfiles[player.id] ?? player.runnerStats })), [availablePlayers, lineupOrder, runnerProfiles]);

  const keepPendingEdit = useCallback(() => {
    const pendingData: PendingLineupEdit = { lineupOrder, baseRunner, runnerOverrides, lineupName, selectedYear, yearlyTeamId, draftPlayers: collectDrafts() };
    savePendingEdit('pending_lineup_edit', pendingEditTarget(id, fromId), pendingData);
  }, [baseRunner, collectDrafts, fromId, id, lineupName, lineupOrder, runnerOverrides, selectedYear, yearlyTeamId]);
  const dropPendingEdit = useCallback(() => { takePendingEdit('pending_lineup_edit', pendingEditTarget(id, fromId)); }, [fromId, id]);

  /** changes는 저장할 때만 바꿀 값이고, savedIds는 이미 저장한 선수의 id다. */
  const handleSave = useCallback(async (changes: { yearlyTeamId?: string; name?: string; year?: number } = {}, savedIds: Map<string, string> = new Map()) => {
    const user = await db.getCurrentUser();
    if (!user) {
      if (confirm('로그인이 필요한 기능입니다. 현재 내용을 임시 저장하고 로그인 모달을 여시겠습니까?')) {
        keepPendingEdit();
        openLoginModal();
      }
      return null;
    }

    const teamId = changes.yearlyTeamId ?? draft?.yearlyTeamId ?? yearlyTeamId;
    const drafts = collectDrafts().filter((player) => !savedIds.has(player.id));
    // 선수만 저장되고 라인업은 저장되지 않는 일을 막는다.
    if (drafts.length && !teamId && isDraftPlayerId(lineupOrder.find(isLineupPlayerId) ?? '')) {
      throw new Error('라인업을 저장할 팀을 정할 수 없습니다. 라인업 정보 편집의 기본 정보에서 팀을 선택해주세요.');
    }
    const ids = new Map([...savedIds, ...await saveDraftPlayers(drafts)]);
    const playerIds = lineupOrder.map((playerId) => ids.get(playerId) ?? playerId);

    const result = await db.saveYearlyLineup({
      id: id !== 'new' ? id || '' : '',
      name: lineupName,
      year: selectedYear,
      playerIds,
      runnerStats: baseRunner.runnerStats,
      yearlyTeamId: draft?.yearlyTeamId ?? yearlyTeamId,
      ...changes,
    });

    if (ids.size) {
      setAvailablePlayers((previous) => previous.map((player) => ids.has(player.id)
        ? { ...player, id: ids.get(player.id)!, runnerStats: runnerProfiles[player.id] ?? player.runnerStats, creatorId: user.id } : player));
      setLineupOrder(playerIds);
    }
    dropPendingEdit();
    recordAnalysisEdit('/lineup', result.id);
    return result.id;
  }, [baseRunner, collectDrafts, draft, dropPendingEdit, id, keepPendingEdit, lineupName, lineupOrder, runnerProfiles, selectedYear, yearlyTeamId]);

  return {
    isLoading,
    yearlyTeamId,
    selectTeam,
    activeTools,
    setActiveTools,
    vizData,
    analysisError: runnerOverrideError || runnerProfileError || analysisError,
    isAnalysisLoading,
    availablePlayers,
    setAvailablePlayers,
    currentLineupPlayers,
    setCurrentLineupPlayers,
    lineupOrder,
    setLineupOrder,
    lineupName,
    setLineupName,
    selectedYear,
    setSelectedYear,
    isEditMode,
    lineupRunnerStats,
    setBaseRunner,
    commonRunner,
    runnerProfiles,
    setRunnerProfiles,
    isToolMenuOpen,
    setIsToolMenuOpen,
    addTool,
    handleSave,
    collectDrafts,
    keepPendingEdit,
    dropPendingEdit,
    isMetaValid: lineupName.trim() !== '' && !isNaN(selectedYear) && selectedYear > 0,
  };
}
