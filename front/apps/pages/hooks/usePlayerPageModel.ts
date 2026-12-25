import { recordAnalysisEdit } from '../../services/recentAnalysisEdits';
import { pendingEditTarget, savePendingEdit, takePendingEdit } from '../../services/pendingEdit';
import * as Calc from '@sit-val/lib/sabermetrics/calc';
import { BatterStats, BatterStatsData } from '@sit-val/types/BatterStats';
import type { IndividualRunnerStats } from '@sit-val/types/IndividualRunnerStats';
import { resolvePlayerRunnerStats } from '../../features/player/playerRunnerProfiles';
import { RunnerStats } from '@sit-val/types/RunnerStats';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { calculateBatterAbility } from '@front/apps/common/api/stats';
import { requestAnalysis } from '@front/apps/services/analysisWorkerClient';
import type { RECalculationResult } from '../../../../backend/analysis';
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

export type PlayerVizData = [RECalculationResult, Calc.WOBAWeights, number, number, number] | null;
type YearlyPlayerWithName = YearlyPlayer & { name?: string };
interface PendingPlayerEdit {
  playerName: string;
  selectedYear: number;
  currentBatterStats: BatterStatsData;
  currentRunnerStats?: IndividualRunnerStats;
  yearlyLeagueId: string;
}

export function usePlayerPageModel(id: string | undefined, fromId: string | null, initialTools: PageToolOption[]) {
  const navigate = useNavigate();
  const [playerYearlyStats, setPlayerYearlyStats] = useState<YearlyPlayer | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [leagueData, setLeagueData] = useState<YearlyLeague | null>(null);
  const [yearlyLeagueId, setYearlyLeagueId] = useState('');
  const [currentBatterStats, setCurrentBatterStats] = useState<BatterStatsData>(INITIAL_BATTER_STATS);
  const [currentRunnerStats, setCurrentRunnerStats] = useState<IndividualRunnerStats>({});
  const commonRunnerStats = leagueData?.runnerStats ?? INITIAL_RUNNER_STATS;
  const [selectedYear, setSelectedYear] = useState(INITIAL_YEAR);
  const [playerName, setPlayerName] = useState('');
  const [isEditMode, setIsEditMode] = useState(false);
  const [isToolMenuOpen, setIsToolMenuOpen] = useState(false);
  const [activeTools, setActiveTools] = useState<PageToolOption[]>(() => identifyInitialTools(initialTools));
  const [leagueAnalysis, setLeagueAnalysis] = useState<{ league: YearlyLeague; result: RECalculationResult } | null>(null);
  const [analysisError, setAnalysisError] = useState('');
  const [isAnalysisLoading, setIsAnalysisLoading] = useState(false);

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
      }

      const data = targetId ? await db.getYearlyPlayerById(targetId) : null;
      if (!active) return;
      if (data) {
        setPlayerYearlyStats(data);
        setCurrentRunnerStats(resolvePlayerRunnerStats(data));
        setCurrentBatterStats(data.stats || INITIAL_BATTER_STATS);
        setSelectedYear(data.year);
        setYearlyLeagueId(data.yearlyLeagueId || '');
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
      }

      setIsEditMode(id === 'new');
      setIsLoading(false);
    };

    fetchData();
    return () => { active = false; };
  }, [fromId, id]);

  useEffect(() => {
    if (!yearlyLeagueId) {
      setLeagueData(null);
      return;
    }

    let active = true;
    db.getYearlyLeagueById(yearlyLeagueId)
      .then((league) => { if (active) setLeagueData(league || null); })
      .catch(() => { if (active) setLeagueData(null); });
    return () => { active = false; };
  }, [yearlyLeagueId]);

  useEffect(() => {
    if (!leagueData || leagueData.id !== yearlyLeagueId) {
      setLeagueAnalysis(null);
      setIsAnalysisLoading(false);
      setAnalysisError('');
      return;
    }
    let active = true;
    const ability = calculateBatterAbility(new BatterStats(leagueData.stats));
    setIsAnalysisLoading(true);
    setLeagueAnalysis(null);
    setAnalysisError('');
    requestAnalysis<RECalculationResult>({ type: 'calculate-re', batterAbility: ability, runnerAbility: commonRunnerStats })
      .then((result) => { if (active) setLeagueAnalysis({ league: leagueData, result }); })
      .catch((error: Error) => { if (active) setAnalysisError(error.message); })
      .finally(() => { if (active) setIsAnalysisLoading(false); });
    return () => { active = false; };
  }, [commonRunnerStats, leagueData, yearlyLeagueId]);

  const vizData = useMemo<PlayerVizData>(() => {
    if (!leagueAnalysis || leagueAnalysis.league !== leagueData || leagueData.id !== yearlyLeagueId) return null;
    const { result: analysisResult } = leagueAnalysis;
    const lgBatter = new BatterStats(leagueData.stats);
    const weights = Calc.calculateWeightedRunValue(lgBatter, analysisResult.runValue);
    const lgWobaRaw = Calc.calculateCustomWOBA(weights, lgBatter);
    return [analysisResult, weights, lgWobaRaw, 0.33 / lgWobaRaw, Calc.calculateLeagueRunPerPA(analysisResult.R[0], lgBatter)];
  }, [leagueAnalysis, leagueData, yearlyLeagueId]);

  const addTool = useCallback((option: PageToolOption) => {
    const tool = createPageTool(option);
    setActiveTools((prev) => [...prev, tool]);
    setIsToolMenuOpen(false);
  }, []);

  const handleSave = useCallback(async () => {
    const user = await db.getCurrentUser();
    if (!user) {
      if (confirm('로그인이 필요한 기능입니다. 현재 내용을 임시 저장하고 로그인 모달을 여시겠습니까?')) {
        const pendingData: PendingPlayerEdit = { playerName, selectedYear, currentBatterStats, currentRunnerStats, yearlyLeagueId };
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
      yearlyTeamIds: playerYearlyStats?.yearlyTeamIds || ([] as string[])
    };

    const result = await db.saveYearlyPlayer(dataToSave);
    takePendingEdit('pending_player_edit', pendingEditTarget(id, fromId));
    recordAnalysisEdit('/player', result.id);
    return result.id;
  }, [currentBatterStats, currentRunnerStats, fromId, id, navigate, playerName, playerYearlyStats, selectedYear, yearlyLeagueId]);

  return {
    playerYearlyStats,
    isLoading,
    leagueData,
    yearlyLeagueId,
    setYearlyLeagueId,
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
