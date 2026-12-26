import { recordAnalysisEdit } from '../../services/recentAnalysisEdits';
import { pendingEditTarget, readPendingEdit, savePendingEdit, takePendingEdit } from '../../services/pendingEdit';
import { createPlaceholderPlayerId, isLineupPlayerId } from '../../services/lineupPlayerId';
import { BatterStats } from '@sit-val-core/types/BatterStats';
import { YearlyPlayer } from '@packages/sit-val/types/Database';
import { RunnerStats } from '@sit-val-core/types/RunnerStats';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { calculateBasicStats } from '@front/apps/common/api/baseball';
import { calculateBatterAbility } from '@sit-val-core/lib/batter-ability';
import { useAnalysis } from './useAnalysis';
import type { LineupCalculationResult } from '@sit-val-core/analysis';
import { openLoginModal } from '@front/apps/services/authModal';
import { db } from '@front/apps/services/db';
import { BasicStats } from '@front/apps/types/BasicStats';
import { useNavigate } from 'react-router-dom';
import { createPageTool, identifyInitialTools, type PageToolOption } from '@front/apps/pages/types/pageTools';

import type { IndividualRunnerStats } from '@sit-val-core/types/IndividualRunnerStats';
import { resolvePlayerRunnerStats } from '../../features/player/playerRunnerProfiles';

export interface LineupPlayerDisplay extends YearlyPlayer {
  name: string;
  leagueName?: string;
}

/** 저장하지 않은 채로 분석을 시작할 라인업 */
export interface LineupDraft {
  name: string;
  year: number;
  /** 저장하지 않은 팀이면 없다. */
  yearlyTeamId?: string;
  runnerStats: RunnerStats;
  playerIds: string[];
  players: LineupPlayerDisplay[];
}

interface PendingLineupEdit {
  lineupOrder: string[];
  lineupRunnerStats: RunnerStats;
  lineupName: string;
  selectedYear: number;
  yearlyTeamId?: string;
}

export const INITIAL_RUNNER_STATS: RunnerStats = {
  passedball: 0.03, s_r1_r2_safe: 0.10, s_r1_r2_out: 0.03,
  s_r2_r3_safe: 0.004, s_r2_r3_out: 0.001, '1B_r2_home_safe': 0.40,
  '1B_r2_home_out': 0.05, '1B_r2_r3_safe': 0.55, '1B_r1_r3_safe': 0.30,
  '1B_r1_r3_out': 0.05, '1B_r1_r2_safe': 0.65, '2B_r1_home_safe': 0.7,
  '2B_r1_home_out': 0.05, '2B_r1_r3_safe': 0.25, fo_r3_home_safe: 0.85,
  fo_r3_home_out: 0.05, fo_r3_r3_safe: 0.10, go_r1_r2_out: 0.3, go_b_r1_out: 0.3
};

export const INITIAL_YEAR = 2024;
export const INITIAL_LINEUP_NAME = '새 라인업';

export type LineupVizData = [LineupCalculationResult, BasicStats, YearlyPlayer['stats']] | null;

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
  const ids = [...new Set(playerIds.filter(isLineupPlayerId))];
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
  const [lineupRunnerStats, setLineupRunnerStats] = useState<RunnerStats>(INITIAL_RUNNER_STATS);
  const [runnerProfiles, setRunnerProfiles] = useState<Record<string, IndividualRunnerStats>>({});
  const [isToolMenuOpen, setIsToolMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;
    teamRequest.current += 1;
    const fetchData = async () => {
      const targetId = draft ? null : id === 'new' ? fromId : id;
      if (!id) return;

      const cached = targetId ? db.getSyncCache<{ playerIds: string[]; runnerStats: RunnerStats; name: string; year: number }>(`yearlyLineup_${targetId}`) : null;
      const cachedPlayers = db.getSyncCache<LineupPlayerDisplay[]>('allYearlyPlayersWithNames') || [];
      const hasCachedPlayers = cached?.playerIds.filter(isLineupPlayerId)
        .every((playerId) => cachedPlayers.some((player) => player.id === playerId));
      if (cached && hasCachedPlayers) {
        setAvailablePlayers(cachedPlayers);
        setLineupOrder(cached.playerIds);
        setLineupRunnerStats(cached.runnerStats);
        setLineupName(cached.name);
        setSelectedYear(cached.year);
        setIsLoading(false);
      } else {
        setIsLoading(true);
        setLineupOrder([]);
        setLineupRunnerStats(INITIAL_RUNNER_STATS);
        setLineupName(INITIAL_LINEUP_NAME);
        setSelectedYear(INITIAL_YEAR);
      }

      const data = draft ?? (targetId ? await db.getYearlyLineupById(targetId) : null);
      if (!active) return;
      setYearlyTeamId(id === 'new' && !draft ? undefined : data?.yearlyTeamId);
      const pendingData = readPendingEdit<PendingLineupEdit>('pending_lineup_edit', pendingEditTarget(id, fromId));
      const lineupPlayers = draft && !pendingData ? draft.players
        : await loadLineupPlayers(pendingData?.lineupOrder ?? data?.playerIds ?? []);
      if (!active) return;
      setAvailablePlayers((previous) => {
        const loadedIds = new Set(lineupPlayers.map((player) => player.id));
        return [...previous.filter((player) => !loadedIds.has(player.id)), ...lineupPlayers];
      });
      if (data) {
        setLineupOrder(data.playerIds);
        setLineupRunnerStats(data.runnerStats);
        setLineupName(data.name);
        setSelectedYear(data.year);
      }
      setIsEditMode(id === 'new' && !draft);

      if (pendingData) {
        takePendingEdit('pending_lineup_edit', pendingEditTarget(id, fromId));
        setLineupOrder(pendingData.lineupOrder);
        setLineupRunnerStats(pendingData.lineupRunnerStats);
        setLineupName(pendingData.lineupName);
        setSelectedYear(pendingData.selectedYear);
        if (pendingData.yearlyTeamId) setYearlyTeamId(pendingData.yearlyTeamId);
      }
      setIsLoading(false);
    };

    setRunnerProfiles({});
    fetchData();
    return () => { active = false; };
  }, [draft, fromId, id, revision]);

  /** 저장하지 않은 라인업의 팀을 정하고 그 팀의 주루값과 연도를 쓴다. */
  const selectTeam = useCallback(async (team: { id: string; year: number }) => {
    const request = ++teamRequest.current;
    setYearlyTeamId(team.id);
    try {
      const runnerStats = await db.getTeamRunnerStats(team.id);
      if (request !== teamRequest.current) return;
      setLineupRunnerStats(runnerStats);
      setSelectedYear(team.year);
    } catch (error) {
      if (request !== teamRequest.current) return;
      setYearlyTeamId(undefined);
      alert(error instanceof Error ? error.message : '팀의 주루값을 불러오지 못했습니다.');
    }
  }, []);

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

  const analysisInput = useMemo(() => {
    if (!lineupInputs) return null;
    const individualRunnerStats = normalizedLineupOrder.map(playerId => {
      const player = currentLineupPlayers.find(candidate => candidate.id === playerId);
      return runnerProfiles[playerId] ?? (player && resolvePlayerRunnerStats(player)) ?? null;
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

  const keepPendingEdit = useCallback(() => {
    const pendingData: PendingLineupEdit = { lineupOrder, lineupRunnerStats, lineupName, selectedYear, yearlyTeamId };
    savePendingEdit('pending_lineup_edit', pendingEditTarget(id, fromId), pendingData);
  }, [fromId, id, lineupName, lineupOrder, lineupRunnerStats, selectedYear, yearlyTeamId]);
  const dropPendingEdit = useCallback(() => { takePendingEdit('pending_lineup_edit', pendingEditTarget(id, fromId)); }, [fromId, id]);

  /** changes는 저장할 때만 바꿀 값이다. */
  const handleSave = useCallback(async (changes: { yearlyTeamId?: string; name?: string; year?: number } = {}) => {
    const user = await db.getCurrentUser();
    if (!user) {
      if (confirm('로그인이 필요한 기능입니다. 현재 내용을 임시 저장하고 로그인 모달을 여시겠습니까?')) {
        keepPendingEdit();
        openLoginModal();
      }
      return null;
    }

    const result = await db.saveYearlyLineup({
      id: id !== 'new' ? id || '' : '',
      name: lineupName,
      year: selectedYear,
      playerIds: lineupOrder,
      runnerStats: lineupRunnerStats,
      yearlyTeamId: draft?.yearlyTeamId ?? yearlyTeamId,
      ...changes,
    });

    dropPendingEdit();
    recordAnalysisEdit('/lineup', result.id);
    return result.id;
  }, [draft, dropPendingEdit, id, keepPendingEdit, lineupName, lineupOrder, lineupRunnerStats, selectedYear, yearlyTeamId]);

  return {
    isLoading,
    yearlyTeamId,
    selectTeam,
    activeTools,
    setActiveTools,
    vizData,
    analysisError,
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
    setLineupRunnerStats,
    runnerProfiles,
    setRunnerProfiles,
    isToolMenuOpen,
    setIsToolMenuOpen,
    addTool,
    handleSave,
    keepPendingEdit,
    dropPendingEdit,
    isMetaValid: lineupName.trim() !== '' && !isNaN(selectedYear) && selectedYear > 0,
  };
}
