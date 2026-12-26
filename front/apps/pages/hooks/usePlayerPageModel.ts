import { recordAnalysisEdit } from '../../services/recentAnalysisEdits';
import { pendingEditTarget, savePendingEdit, takePendingEdit } from '../../services/pendingEdit';
import { buildPlayerVizData, type PlayerVizData } from '../../features/player/playerVizData';
import { BatterStats, BatterStatsData } from '@sit-val-core/types/BatterStats';
import type { IndividualRunnerStats } from '@sit-val-core/types/IndividualRunnerStats';
import { resolvePlayerRunnerStats } from '../../features/player/playerRunnerProfiles';
import { RunnerStats } from '@sit-val-core/types/RunnerStats';
import type { ResolveConnection } from '../../features/connect/ConnectPicker';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { calculateBatterAbility } from '@sit-val-core/lib/batter-ability';
import { useAnalysis } from './useAnalysis';
import type { RECalculationResult } from '@sit-val-core/analysis';
import { pickTeamId } from '@front/apps/features/hierarchy/trail';
import type { ReferenceLeague } from '@front/apps/services/db/referenceLeague';
import { db } from '@front/apps/services/db';
import { YearlyLeague, YearlyPlayer } from '@front/apps/types/Database';
import { createPageTool, identifyInitialTools, type PageToolOption } from '@front/apps/pages/types/pageTools';
import { useNavigate } from 'react-router-dom';
import { openLoginModal } from '@front/apps/services/authModal';

export const INITIAL_BATTER_STATS: BatterStatsData = { '1B': 0, '2B': 0, '3B': 0, hr: 0, bb: 0, so: 0, go: 0, fo: 0, sf: 0, sh: 0, hbp: 0 };
const INITIAL_RUNNER_STATS: RunnerStats = {
  passedball: 0.03, s_r1_r2_safe: 0.10, s_r1_r2_out: 0.03,
  s_r2_r3_safe: 0.004, s_r2_r3_out: 0.001, '1B_r2_home_safe': 0.40,
  '1B_r2_home_out': 0.05, '1B_r2_r3_safe': 0.55, '1B_r1_r3_safe': 0.30,
  '1B_r1_r3_out': 0.05, '1B_r1_r2_safe': 0.65, '2B_r1_home_safe': 0.7,
  '2B_r1_home_out': 0.05, '2B_r1_r3_safe': 0.25, fo_r3_home_safe: 0.85,
  fo_r3_home_out: 0.05, fo_r3_r3_safe: 0.10, go_r1_r2_out: 0.3, go_b_r1_out: 0.3
};

const INITIAL_YEAR = 2024;

type YearlyPlayerWithName = YearlyPlayer & { name?: string };
interface PendingPlayerEdit {
  playerName: string;
  selectedYear: number;
  currentBatterStats: BatterStatsData;
  currentRunnerStats?: IndividualRunnerStats;
  yearlyLeagueId: string;
  yearlyTeamIds?: string[];
}

export function usePlayerPageModel(id: string | undefined, fromId: string | null, initialTools: PageToolOption[], enteredTeamId: string | null = null) {
  const navigate = useNavigate();
  const [playerYearlyStats, setPlayerYearlyStats] = useState<YearlyPlayer | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadedLeague, setLoadedLeague] = useState<{ key: string; reference: ReferenceLeague | null } | null>(null);
  const leagueData = loadedLeague?.reference?.league ?? null;
  const [yearlyLeagueId, setYearlyLeagueId] = useState('');
  const [yearlyTeamIds, setYearlyTeamIds] = useState<string[]>([]);
  const [currentBatterStats, setCurrentBatterStats] = useState<BatterStatsData>(INITIAL_BATTER_STATS);
  const [currentRunnerStats, setCurrentRunnerStats] = useState<IndividualRunnerStats>({});
  const commonRunnerStats = leagueData?.runnerStats ?? INITIAL_RUNNER_STATS;
  const [selectedYear, setSelectedYear] = useState(INITIAL_YEAR);
  const [playerName, setPlayerName] = useState('');
  const [isEditMode, setIsEditMode] = useState(false);
  const [isToolMenuOpen, setIsToolMenuOpen] = useState(false);
  const [activeTools, setActiveTools] = useState<PageToolOption[]>(() => identifyInitialTools(initialTools));

  useEffect(() => {
    let active = true;
    const fetchData = async () => {
      const targetId = id === 'new' ? fromId : id;
      if (!id) return;
      setCurrentRunnerStats({});

      const cached = targetId ? db.getSyncCache<YearlyPlayerWithName>(`yearlyPlayer_${targetId}`) : null;
      if (cached) {
        setPlayerYearlyStats(cached);
        setCurrentRunnerStats(resolvePlayerRunnerStats(cached));
        setCurrentBatterStats(cached.stats || INITIAL_BATTER_STATS);
        setSelectedYear(cached.year);
        setYearlyLeagueId(cached.yearlyLeagueId || '');
        setYearlyTeamIds(cached.yearlyTeamIds ?? []);
        if (cached.name) {
          setPlayerName(cached.name);
          setIsLoading(false);
        }
      } else {
        setIsLoading(true);
        setPlayerYearlyStats(null);
        setCurrentBatterStats(INITIAL_BATTER_STATS);
        setSelectedYear(INITIAL_YEAR);
        setYearlyLeagueId('');
        setYearlyTeamIds([]);
      }

      const data = targetId ? await db.getYearlyPlayerById(targetId) : null;
      if (!active) return;
      if (data) {
        setPlayerYearlyStats(data);
        setCurrentRunnerStats(resolvePlayerRunnerStats(data));
        setCurrentBatterStats(data.stats || INITIAL_BATTER_STATS);
        setSelectedYear(data.year);
        setYearlyLeagueId(data.yearlyLeagueId || '');
        setYearlyTeamIds(data.yearlyTeamIds ?? []);
        setPlayerName(data.name);
      } else if (id === 'new') {
        setPlayerName('신규 분석');
      } else {
        setPlayerName('알 수 없음');
      }

      const pendingData = takePendingEdit<PendingPlayerEdit>('pending_player_edit', pendingEditTarget(id, fromId));
      if (pendingData) {
        setPlayerName(pendingData.playerName);
        setSelectedYear(pendingData.selectedYear);
        setCurrentBatterStats(pendingData.currentBatterStats);
        setCurrentRunnerStats(pendingData.currentRunnerStats ?? {});
        setYearlyLeagueId(pendingData.yearlyLeagueId);
        if (pendingData.yearlyTeamIds) setYearlyTeamIds(pendingData.yearlyTeamIds);
      }

      setIsEditMode(id === 'new');
      setIsLoading(false);
    };

    fetchData();
    return () => { active = false; };
  }, [fromId, id]);

  const referenceTeamId = pickTeamId(yearlyTeamIds, enteredTeamId, playerYearlyStats?.rosterTeamIds);
  const referenceKey = yearlyLeagueId || referenceTeamId ? `${yearlyLeagueId}|${referenceTeamId ?? ''}` : '';
  useEffect(() => {
    if (!referenceKey) {
      setLoadedLeague(null);
      return;
    }

    let active = true;
    db.getReferenceLeague(yearlyLeagueId, referenceTeamId)
      .then((reference) => { if (active) setLoadedLeague({ key: referenceKey, reference }); })
      .catch(() => { if (active) setLoadedLeague({ key: referenceKey, reference: null }); });
    return () => { active = false; };
  }, [referenceKey, referenceTeamId, yearlyLeagueId]);

  const isLeagueLoading = Boolean(referenceKey) && loadedLeague?.key !== referenceKey;
  const analysisInput = useMemo(() => referenceKey && !isLeagueLoading && leagueData ? {
    league: leagueData,
    request: { type: 'calculate-re' as const, batterAbility: calculateBatterAbility(new BatterStats(leagueData.stats)), runnerAbility: commonRunnerStats },
  } : null, [commonRunnerStats, isLeagueLoading, leagueData, referenceKey]);
  const { settled, isLoading: isCalculating, error: analysisError } = useAnalysis<RECalculationResult, NonNullable<typeof analysisInput>>(analysisInput);
  const isAnalysisLoading = isLeagueLoading || isCalculating;
  const hasLeague = isLeagueLoading || analysisInput !== null;

  const vizData = useMemo<PlayerVizData>(() =>
    hasLeague && settled?.result ? buildPlayerVizData(settled.result, settled.input.league.stats) : null
  , [hasLeague, settled]);

  const addTool = useCallback((option: PageToolOption) => {
    const tool = createPageTool(option);
    setActiveTools((prev) => [...prev, tool]);
    setIsToolMenuOpen(false);
  }, []);

  const handleSave = useCallback(async () => {
    const user = await db.getCurrentUser();
    if (!user) {
      if (confirm('로그인이 필요한 기능입니다. 현재 내용을 임시 저장하고 로그인 모달을 여시겠습니까?')) {
        const pendingData: PendingPlayerEdit = { playerName, selectedYear, currentBatterStats, currentRunnerStats, yearlyLeagueId, yearlyTeamIds };
        savePendingEdit('pending_player_edit', pendingEditTarget(id, fromId), pendingData);
        openLoginModal();
      }
      return;
    }

    const playerIdToUse = playerYearlyStats?.playerId || `player-${Date.now()}`;
    const statsInstance = new BatterStats(currentBatterStats || INITIAL_BATTER_STATS);
    const dataToSave = {
      id: playerYearlyStats?.id || '',
      playerId: playerIdToUse,
      year: selectedYear,
      stats: { ...(currentBatterStats || INITIAL_BATTER_STATS), pa: statsInstance.pa, r: 0, rbi: 0 } as any,
      name: playerName || '',
      runnerStats: currentRunnerStats,
      yearlyLeagueId: yearlyLeagueId || null,
      yearlyTeamIds,
    };

    const result = await db.saveYearlyPlayer(dataToSave);
    takePendingEdit('pending_player_edit', pendingEditTarget(id, fromId));
    recordAnalysisEdit('/player', result.id);
    return result.id;
  }, [currentBatterStats, currentRunnerStats, fromId, id, navigate, playerName, playerYearlyStats, selectedYear, yearlyLeagueId, yearlyTeamIds]);

  /** 새 선수는 화면에만 반영하고, 저장된 선수는 저장돼 있던 기록에 연결만 바꿔 바로 저장한다. */
  const connect = useCallback(async (resolve: ResolveConnection) => {
    if (id === 'new') {
      const { league, team } = await resolve();
      setYearlyLeagueId(league?.id ?? '');
      setYearlyTeamIds((previous) => team ? [team.id] : league?.id === yearlyLeagueId ? previous : []);
      setSelectedYear((team ?? league)!.year);
      return null;
    }
    if (!playerYearlyStats) return null;
    const user = await db.getCurrentUser();
    if (!user) {
      if (confirm('연결하려면 로그인이 필요합니다. 로그인하시겠습니까?')) openLoginModal();
      return null;
    }
    const isMine = playerYearlyStats.creatorId === user.id;
    if (!isMine && !confirm('내 기록이 아닙니다. 내 사본을 만들어 연결하시겠습니까?')) return null;

    const { league, team } = await resolve();
    const teamIds = team ? [team.id] : [];
    const result = await db.saveYearlyPlayer({ ...playerYearlyStats, yearlyLeagueId: league?.id, yearlyTeamIds: teamIds });
    recordAnalysisEdit('/player', result.id);
    if (isMine) {
      setPlayerYearlyStats({ ...playerYearlyStats, yearlyLeagueId: league?.id, yearlyTeamIds: teamIds });
      setYearlyLeagueId(league?.id ?? '');
      setYearlyTeamIds(teamIds);
    }
    return result.id;
  }, [id, playerYearlyStats, yearlyLeagueId]);

  return {
    playerYearlyStats,
    isLoading,
    leagueData,
    isTeamAverage: loadedLeague?.reference?.isTeamAverage ?? false,
    yearlyLeagueId,
    setYearlyLeagueId,
    yearlyTeamIds,
    connect,
    currentBatterStats,
    setCurrentBatterStats,
    currentRunnerStats,
    setCurrentRunnerStats,
    commonRunnerStats,
    selectedYear,
    setSelectedYear,
    playerName,
    setPlayerName,
    isEditMode,
    isToolMenuOpen,
    setIsToolMenuOpen,
    activeTools,
    setActiveTools,
    addTool,
    vizData,
    analysisError,
    isAnalysisLoading,
    handleSave,
    isMetaValid: (playerName || '').trim() !== '' && !isNaN(selectedYear) && selectedYear > 0,
  };
}
