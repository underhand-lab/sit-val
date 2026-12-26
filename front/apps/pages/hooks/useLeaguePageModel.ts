import { recordAnalysisEdit } from '../../services/recentAnalysisEdits';
import { pendingEditTarget, savePendingEdit, takePendingEdit } from '../../services/pendingEdit';
import * as Calc from '@sit-val-core/lib/sabermetrics/calc';
import { BatterStats, BatterStatsData } from '@sit-val-core/types/BatterStats';
import { RunnerStats } from '@sit-val-core/types/RunnerStats';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { calculateBasicStats } from '@front/apps/common/api/baseball';
import { calculateBatterAbility } from '@sit-val-core/lib/batter-ability';
import { useAnalysis } from './useAnalysis';
import type { RECalculationResult } from '@sit-val-core/analysis';
import { db } from '@front/apps/services/db';
import { useUserId } from '@front/apps/services/useUserId';
import { BasicStats } from '@front/apps/types/BasicStats';
import { League, YearlyLeague } from '@front/apps/types/Database';
import { createPageTool, identifyInitialTools, type PageToolOption } from '@front/apps/pages/types/pageTools';
import { useLoad } from '@front/apps/features/hierarchy/useLoad';
import { calculateQualifiedPa, EMPTY_QUALIFYING, isQualifyingValid, toQualifyingInput, toQualifyingRule, type QualifyingInput } from '@front/apps/features/league/qualifying';
import { openLoginModal } from '@front/apps/services/authModal';
import { DEFAULT_RUNNER_STATS, findRunnerStatsError } from '@front/apps/services/commonRunnerStats';

const INITIAL_BATTER_STATS: BatterStatsData = { '1B': 65, '2B': 23, '3B': 0, hr: 56, bb: 111, so: 89, go: 117, fo: 135, sf: 6, sh: 0, hbp: 0 };

const INITIAL_YEAR = 2024;
const loadLeagues = () => db.getLeagues();
const loadCanRename = (leagueId: string) => db.canRenameLeague(leagueId);

const NO_LEAGUES: League[] = [];

interface PendingLeagueEdit {
  leagueIdInput: string;
  newLeagueName?: string;
  selectedYear: number;
  leagueBatterStats: BatterStatsData;
  leagueRunnerStats: RunnerStats;
  qualifying?: QualifyingInput;
}

export type LeagueVizData = [RECalculationResult, Calc.WOBAWeights, number, number, number, BasicStats] | null;

export function useLeaguePageModel(id: string | undefined, initialTools: PageToolOption[]) {
  const navigate = useNavigate();
  const userId = useUserId();
  const [yearlyLeagueData, setYearlyLeagueData] = useState<YearlyLeague | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditMode, setIsEditMode] = useState(false);
  const [leagueBatterStats, setLeagueBatterStats] = useState<BatterStatsData>(INITIAL_BATTER_STATS);
  const [leagueRunnerStats, setLeagueRunnerStats] = useState(DEFAULT_RUNNER_STATS);
  const [isToolMenuOpen, setIsToolMenuOpen] = useState(false);
  const [selectedYear, setSelectedYear] = useState<number>(INITIAL_YEAR);
  const [leagueIdInput, setLeagueIdInput] = useState('');
  const [newLeagueName, setNewLeagueName] = useState('');
  /** 바꿀 리그 이름. 바꾸는 중이 아니면 null이다. */
  const [leagueRename, setLeagueRename] = useState<string | null>(null);
  const [leaguesRevision, setLeaguesRevision] = useState(0);
  const { data: leagues } = useLoad('leagues', loadLeagues, { revision: leaguesRevision });
  const { data: canRenameLeague } = useLoad(userId && leagueIdInput ? leagueIdInput : undefined, loadCanRename);
  const [qualifying, setQualifying] = useState(EMPTY_QUALIFYING);
  const [activeTools, setActiveTools] = useState<PageToolOption[]>(() => identifyInitialTools(initialTools));

  useEffect(() => {
    let active = true;
    const fetchData = async () => {
      const targetId = id === 'new' ? null : id;
      if (!id) return;
      setLeagueRename(null);

      const cached = targetId ? db.getSyncCache<YearlyLeague>(`yearlyLeague_${targetId}`) : null;
      if (cached) {
        setYearlyLeagueData(cached);
        setLeagueBatterStats(cached.stats);
        setLeagueRunnerStats(cached.runnerStats || DEFAULT_RUNNER_STATS);
        setSelectedYear(cached.year);
        setLeagueIdInput(cached.leagueId);
        setNewLeagueName('');
        setQualifying(toQualifyingInput(cached));
        setIsLoading(false);
      } else {
        setIsLoading(true);
        setYearlyLeagueData(null);
        setLeagueBatterStats(INITIAL_BATTER_STATS);
        setLeagueRunnerStats(DEFAULT_RUNNER_STATS);
        setSelectedYear(INITIAL_YEAR);
        setLeagueIdInput('');
        setNewLeagueName('');
        setQualifying(EMPTY_QUALIFYING);
      }

      const data = targetId ? await db.getYearlyLeagueById(targetId) : null;
      if (!active) return;
      if (data) {
        setYearlyLeagueData(data);
        setLeagueBatterStats(data.stats);
        setLeagueRunnerStats(data.runnerStats || DEFAULT_RUNNER_STATS);
        setSelectedYear(data.year);
        setLeagueIdInput(data.leagueId);
        setQualifying(toQualifyingInput(data));
      }
      setIsEditMode(id === 'new');

      const pendingData = takePendingEdit<PendingLeagueEdit>('pending_league_edit', pendingEditTarget(id, null));
      if (pendingData) {
        setLeagueBatterStats(pendingData.leagueBatterStats);
        setSelectedYear(pendingData.selectedYear);
        setLeagueIdInput(pendingData.leagueIdInput);
        setNewLeagueName(pendingData.newLeagueName ?? '');
        setLeagueRunnerStats(pendingData.leagueRunnerStats);
        setQualifying(pendingData.qualifying ?? EMPTY_QUALIFYING);
      }
      setIsLoading(false);
    };

    fetchData();
    return () => { active = false; };
  }, [id]);

  const setLeagueChoice = useCallback(({ id: leagueId, newName }: { id: string; newName: string }) => {
    setLeagueIdInput(leagueId);
    setNewLeagueName(newName);
    setLeagueRename(null);
  }, []);

  const addTool = useCallback((option: PageToolOption) => {
    const tool = createPageTool(option);
    setActiveTools((prev) => [...prev, tool]);
    setIsToolMenuOpen(false);
  }, []);

  const runnerStatsError = useMemo(
    () => findRunnerStatsError(yearlyLeagueData?.runnerStats ?? DEFAULT_RUNNER_STATS, leagueRunnerStats),
    [leagueRunnerStats, yearlyLeagueData],
  );
  /** 주루값이 올바르지 않으면 계산하지 않고 마지막 결과를 유지한다. */
  const analysisInput = useMemo(() => runnerStatsError ? null : ({
    batterStats: leagueBatterStats,
    request: { type: 'calculate-re' as const, batterAbility: calculateBatterAbility(new BatterStats(leagueBatterStats)), runnerAbility: leagueRunnerStats },
  }), [leagueBatterStats, leagueRunnerStats, runnerStatsError]);
  const { settled, isLoading: isAnalysisLoading, error: analysisError } = useAnalysis<RECalculationResult, NonNullable<typeof analysisInput>>(analysisInput);

  const vizData = useMemo<LeagueVizData>(() => {
    if (!settled?.result) return null;
    const { result, input } = settled;
    const batterStats = new BatterStats(input.batterStats);
    const basic = calculateBasicStats(batterStats);
    const weights = Calc.calculateWeightedRunValue(batterStats, result.runValue);
    const lgWobaRaw = Calc.calculateCustomWOBA(weights, batterStats);
    return [result, weights, lgWobaRaw, 0.33 / lgWobaRaw, Calc.calculateLeagueRunPerPA(result.R[0], batterStats), basic];
  }, [settled]);

  const renamedLeagueName = leagueRename?.trim();
  const handleSave = useCallback(async () => {
    const user = await db.getCurrentUser();
    if (!user) {
      if (confirm('로그인이 필요한 기능입니다. 현재 내용을 임시 저장하고 로그인 모달을 여시겠습니까?')) {
        const pendingData: PendingLeagueEdit = { leagueIdInput, newLeagueName, selectedYear, leagueBatterStats, leagueRunnerStats, qualifying };
        savePendingEdit('pending_league_edit', pendingEditTarget(id, null), pendingData);
        openLoginModal();
      }
      return null;
    }

    const actualId = id === 'new' ? '' : id || '';
    const { games, qualifiedPaPerGame } = toQualifyingRule(qualifying);
    const leagueData = {
      id: actualId,
      leagueId: leagueIdInput,
      newLeagueName,
      renamedLeagueName: renamedLeagueName === leagues?.find((league) => league.id === leagueIdInput)?.name ? undefined : renamedLeagueName,
      year: selectedYear,
      stats: { ...leagueBatterStats, r: 0, rbi: 0 },
      runnerStats: leagueRunnerStats,
      // 값이 없던 항목을 비워 둔 채 저장하면 보내지 않는다.
      games: games ?? (yearlyLeagueData?.games ? null : undefined),
      qualifiedPaPerGame: qualifiedPaPerGame ?? (yearlyLeagueData?.qualifiedPaPerGame ? null : undefined),
    };
    const result = await db.saveYearlyLeague(leagueData);
    takePendingEdit('pending_league_edit', pendingEditTarget(id, null));
    setLeagueIdInput(result.leagueId);
    setNewLeagueName('');
    setLeagueRename(null);
    setLeaguesRevision((previous) => previous + 1);
    recordAnalysisEdit('/league', result.id);
    return result.id;
  }, [id, leagueBatterStats, leagueIdInput, leagueRunnerStats, leagues, navigate, newLeagueName, qualifying, renamedLeagueName, selectedYear, yearlyLeagueData]);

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
    leagues: leagues ?? NO_LEAGUES,
    leagueIdInput,
    newLeagueName,
    setLeagueChoice,
    canRenameLeague: Boolean(canRenameLeague),
    leagueRename,
    setLeagueRename,
    qualifying,
    setQualifying,
    qualifiedPa: calculateQualifiedPa(toQualifyingRule(qualifying)),
    activeTools,
    setActiveTools,
    addTool,
    vizData,
    analysisError: runnerStatsError || analysisError,
    runnerStatsError,
    isAnalysisLoading,
    handleSave,
    canEdit: id === 'new' || Boolean(userId && yearlyLeagueData?.creatorId === userId),
    isMetaValid: Boolean(leagueIdInput || newLeagueName) && renamedLeagueName !== '' && !isNaN(selectedYear) && selectedYear > 0 && isQualifyingValid(qualifying) && !runnerStatsError,
  };
}
