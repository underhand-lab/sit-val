import { recordAnalysisEdit } from '../../services/recentAnalysisEdits';
import { pendingEditTarget, savePendingEdit, takePendingEdit } from '../../services/pendingEdit';
import * as Calc from '@sit-val/lib/sabermetrics/calc';
import { BatterStats, BatterStatsData } from '@sit-val/types/BatterStats';
import { RunnerStats } from '@sit-val/types/RunnerStats';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { calculateBasicStats } from '@front/apps/common/api/baseball';
import { calculateBatterAbility } from '@front/apps/common/api/stats';
import { requestAnalysis } from '@front/apps/services/analysisWorkerClient';
import type { RECalculationResult } from '../../../../backend/analysis';
import { db } from '@front/apps/services/db';
import { useUserId } from '@front/apps/services/useUserId';
import { BasicStats } from '@front/apps/types/BasicStats';
import { YearlyLeague } from '@front/apps/types/Database';
import { createPageTool, identifyInitialTools, type PageToolOption } from '@front/apps/pages/types/pageTools';
import { openLoginModal } from '@front/apps/services/authModal';

const INITIAL_BATTER_STATS: BatterStatsData = { '1B': 65, '2B': 23, '3B': 0, hr: 56, bb: 111, so: 89, go: 117, fo: 135, sf: 6, sh: 0, hbp: 0 };
const INITIAL_RUNNER_STATS: RunnerStats = { passedball: 0.03, s_r1_r2_safe: 0.10, s_r1_r2_out: 0.03, s_r2_r3_safe: 0.004, s_r2_r3_out: 0.001, '1B_r2_home_safe': 0.40, '1B_r2_home_out': 0.05, '1B_r2_r3_safe': 0.55, '1B_r1_r3_safe': 0.30, '1B_r1_r3_out': 0.05, '1B_r1_r2_safe': 0.65, '2B_r1_home_safe': 0.7, '2B_r1_home_out': 0.05, '2B_r1_r3_safe': 0.25, fo_r3_home_safe: 0.85, fo_r3_home_out: 0.05, fo_r3_r3_safe: 0.10, go_r1_r2_out: 0.3, go_b_r1_out: 0.3 };

const INITIAL_YEAR = 2024;
const INITIAL_LEAGUE_ID = 'kbo';

interface PendingLeagueEdit {
  leagueIdInput: string;
  selectedYear: number;
  leagueBatterStats: BatterStatsData;
  leagueRunnerStats: RunnerStats;
}

export type LeagueVizData = [RECalculationResult, Calc.WOBAWeights, number, number, number, BasicStats] | null;

export function useLeaguePageModel(id: string | undefined, initialTools: PageToolOption[]) {
  const navigate = useNavigate();
  const userId = useUserId();
  const [yearlyLeagueData, setYearlyLeagueData] = useState<YearlyLeague | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditMode, setIsEditMode] = useState(false);
  const [leagueBatterStats, setLeagueBatterStats] = useState<BatterStatsData>(INITIAL_BATTER_STATS);
  const [leagueRunnerStats, setLeagueRunnerStats] = useState(INITIAL_RUNNER_STATS);
  const [isToolMenuOpen, setIsToolMenuOpen] = useState(false);
  const [selectedYear, setSelectedYear] = useState<number>(INITIAL_YEAR);
  const [leagueIdInput, setLeagueIdInput] = useState<string>(INITIAL_LEAGUE_ID);
  const [activeTools, setActiveTools] = useState<PageToolOption[]>(() => identifyInitialTools(initialTools));
  const [analysisResult, setAnalysisResult] = useState<RECalculationResult | null>(null);
  const [analysisError, setAnalysisError] = useState('');
  const [isAnalysisLoading, setIsAnalysisLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const fetchData = async () => {
      const targetId = id === 'new' ? null : id;
      if (!id) return;

      const cached = targetId ? db.getSyncCache<YearlyLeague>(`yearlyLeague_${targetId}`) : null;
      if (cached) {
        setYearlyLeagueData(cached);
        setLeagueBatterStats(cached.stats);
        setLeagueRunnerStats(cached.runnerStats || INITIAL_RUNNER_STATS);
        setSelectedYear(cached.year);
        setLeagueIdInput(cached.leagueId);
        setIsLoading(false);
      } else {
        setIsLoading(true);
        setYearlyLeagueData(null);
        setLeagueBatterStats(INITIAL_BATTER_STATS);
        setLeagueRunnerStats(INITIAL_RUNNER_STATS);
        setSelectedYear(INITIAL_YEAR);
        setLeagueIdInput(INITIAL_LEAGUE_ID);
      }

      const data = targetId ? await db.getYearlyLeagueById(targetId) : null;
      if (!active) return;
      if (data) {
        setYearlyLeagueData(data);
        setLeagueBatterStats(data.stats);
        setLeagueRunnerStats(data.runnerStats || INITIAL_RUNNER_STATS);
        setSelectedYear(data.year);
        setLeagueIdInput(data.leagueId);
      }
      setIsEditMode(id === 'new');

      const pendingData = takePendingEdit<PendingLeagueEdit>('pending_league_edit', pendingEditTarget(id, null));
      if (pendingData) {
        setLeagueBatterStats(pendingData.leagueBatterStats);
        setSelectedYear(pendingData.selectedYear);
        setLeagueIdInput(pendingData.leagueIdInput);
        setLeagueRunnerStats(pendingData.leagueRunnerStats);
      }
      setIsLoading(false);
    };

    fetchData();
    return () => { active = false; };
  }, [id]);

  const addTool = useCallback((option: PageToolOption) => {
    const tool = createPageTool(option);
    setActiveTools((prev) => [...prev, tool]);
    setIsToolMenuOpen(false);
  }, []);

  useEffect(() => {
    let active = true;
    const batterStats = new BatterStats(leagueBatterStats);
    const ability = calculateBatterAbility(batterStats);
    setIsAnalysisLoading(true);
    setAnalysisResult(null);
    setAnalysisError('');
    requestAnalysis<RECalculationResult>({ type: 'calculate-re', batterAbility: ability, runnerAbility: leagueRunnerStats })
      .then((result) => { if (active) setAnalysisResult(result); })
      .catch((error: Error) => { if (active) setAnalysisError(error.message); })
      .finally(() => { if (active) setIsAnalysisLoading(false); });
    return () => { active = false; };
  }, [leagueBatterStats, leagueRunnerStats]);

  const vizData = useMemo<LeagueVizData>(() => {
    if (!analysisResult) return null;
    const batterStats = new BatterStats(leagueBatterStats);
    const basic = calculateBasicStats(batterStats);
    const weights = Calc.calculateWeightedRunValue(batterStats, analysisResult.runValue);
    const lgWobaRaw = Calc.calculateCustomWOBA(weights, batterStats);
    return [analysisResult, weights, lgWobaRaw, 0.33 / lgWobaRaw, Calc.calculateLeagueRunPerPA(analysisResult.R[0], batterStats), basic];
  }, [analysisResult, leagueBatterStats]);

  const handleSave = useCallback(async () => {
    const user = await db.getCurrentUser();
    if (!user) {
      if (confirm('로그인이 필요한 기능입니다. 현재 내용을 임시 저장하고 로그인 모달을 여시겠습니까?')) {
        const pendingData: PendingLeagueEdit = { leagueIdInput, selectedYear, leagueBatterStats, leagueRunnerStats };
        savePendingEdit('pending_league_edit', pendingEditTarget(id, null), pendingData);
        openLoginModal();
      }
      return null;
    }

    const actualId = id === 'new' ? '' : id || '';
    const leagueData = {
      id: actualId,
      leagueId: leagueIdInput,
      year: selectedYear,
      stats: { ...leagueBatterStats, r: 0, rbi: 0 },
      runnerStats: leagueRunnerStats,
    };
    const result = await db.saveYearlyLeague(leagueData);
    takePendingEdit('pending_league_edit', pendingEditTarget(id, null));
    recordAnalysisEdit('/league', result.id);
    return result.id;
  }, [id, leagueBatterStats, leagueIdInput, leagueRunnerStats, navigate, selectedYear]);

  return {
    yearlyLeagueData,
    isLoading,
    isEditMode,
    setIsEditMode,
    leagueBatterStats,
    setLeagueBatterStats,
    leagueRunnerStats,
    setLeagueRunnerStats,
    isToolMenuOpen,
    setIsToolMenuOpen,
    selectedYear,
    setSelectedYear,
    leagueIdInput,
    setLeagueIdInput,
    activeTools,
    setActiveTools,
    addTool,
    vizData,
    analysisError,
    isAnalysisLoading,
    handleSave,
    canEdit: id === 'new' || Boolean(userId && yearlyLeagueData?.creatorId === userId),
    isMetaValid: leagueIdInput.trim() !== '' && !isNaN(selectedYear) && selectedYear > 0,
  };
}
