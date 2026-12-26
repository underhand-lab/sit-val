import { recordAnalysisEdit } from '../../services/recentAnalysisEdits';
import { TableScrollFade } from '@sit-val/components/TableScrollFade';
import { useState, type Dispatch, type SetStateAction } from 'react';
import { Div } from '@shared/bridges/UIBridge';
import type { BatterStatsData } from '@sit-val-core/types/BatterStats';
import type { RunnerStats } from '@sit-val-core/types/RunnerStats';
import type { IndividualRunnerStats } from '@sit-val-core/types/IndividualRunnerStats';
import { PlayerAbilityEditor } from '../../features/player/components/PlayerAbilityEditor';
import { checkRunnerProfile, resolvePlayerRunnerStats } from '../../features/player/playerRunnerProfiles';
import { SearchSelect } from '../../features/search/SearchSelect';
import { openLoginModal } from '../../services/authModal';
import { db } from '../../services/db';
import { isDraftPlayerId, saveDraftPlayers } from '../../services/draftPlayers';
import type { LineupPlayerDisplay } from '../hooks/useLineupPageModel';
import { BatterStats } from '@sit-val-core/types/BatterStats';

export interface LineupPlayerAbilityEditorProps {
  currentLineupPlayers: LineupPlayerDisplay[];
  setCurrentLineupPlayers: Dispatch<SetStateAction<LineupPlayerDisplay[]>>;
  setAvailablePlayers: Dispatch<SetStateAction<LineupPlayerDisplay[]>>;
  setLineupOrder: Dispatch<SetStateAction<string[]>>;
  runnerProfiles: Record<string, IndividualRunnerStats>;
  setRunnerProfiles: Dispatch<SetStateAction<Record<string, IndividualRunnerStats>>>;
  common: RunnerStats;
}

export function LineupPlayerAbilityEditor({
  currentLineupPlayers, setCurrentLineupPlayers, setAvailablePlayers, setLineupOrder,
  runnerProfiles, setRunnerProfiles, common,
}: LineupPlayerAbilityEditorProps) {
  const [selectedSlot, setSelectedSlot] = useState('');
  const [saving, setSaving] = useState(false);
  const options = currentLineupPlayers.flatMap((player, slot) => player.id.startsWith('placeholder') ? [] : [
    { value: String(slot), year: player.year, league: player.leagueName, name: `${slot + 1}번 ${player.name}` },
  ]);
  const slot = options.find(option => option.value === selectedSlot)?.value ?? options[0]?.value;
  const player = slot === undefined ? undefined : currentLineupPlayers[Number(slot)];
  if (!player) return <p>라인업에 선수를 먼저 추가해주세요.</p>;

  const stats = new BatterStats(player.stats);
  const hits = stats['1B'] + stats['2B'] + stats['3B'] + stats.hr;
  const atBats = hits + stats.so + stats.go + stats.fo - stats.sf;
  const average = atBats ? hits / atBats : 0;
  const onBase = hits + stats.bb + stats.hbp;
  const obp = stats.pa ? onBase / stats.pa : 0;
  const totalBases = stats['1B'] + 2 * stats['2B'] + 3 * stats['3B'] + 4 * stats.hr;
  const slugging = atBats ? totalBases / atBats : 0;

  const runnerStats = runnerProfiles[player.id] ?? resolvePlayerRunnerStats(player);
  const { error: runnerError } = checkRunnerProfile(player, runnerProfiles[player.id], common);
  const updateBatter = (stats: BatterStatsData) => {
    const update = (previous: LineupPlayerDisplay[]) => previous.map(candidate =>
      candidate.id === player.id ? { ...candidate, stats: { ...candidate.stats, ...stats } } : candidate);
    setAvailablePlayers(update);
    setCurrentLineupPlayers(update);
  };

  const save = async () => {
    setSaving(true);
    try {
      if (!await db.getCurrentUser()) {
        if (confirm('저장하려면 로그인이 필요합니다. 로그인하시겠습니까? 고친 내용은 화면에 그대로 남습니다.')) openLoginModal();
        return;
      }
      const id = isDraftPlayerId(player.id) ? (await saveDraftPlayers([{ ...player, runnerStats }])).get(player.id)! : (await db.saveYearlyPlayer({
        id: player.id, playerId: player.playerId, year: player.year, yearlyLeagueId: player.yearlyLeagueId,
        yearlyTeamIds: player.yearlyTeamIds, stats: player.stats, runnerStats,
      })).id;
      recordAnalysisEdit('/player', id);
      if (id !== player.id) {
        const saved = await db.getYearlyPlayerById(id);
        if (!saved) throw new Error('저장한 선수 시즌을 불러올 수 없습니다.');
        setAvailablePlayers(previous => [...previous.filter(candidate => candidate.id !== id), saved]);
        setLineupOrder(previous => previous.map(playerId => playerId === player.id ? id : playerId));
      } else {
        const update = (previous: LineupPlayerDisplay[]) => previous.map(candidate =>
          candidate.id === id ? { ...candidate, runnerStats } : candidate);
        setAvailablePlayers(update);
        setCurrentLineupPlayers(update);
      }
    } catch (error) {
      alert(error instanceof Error ? error.message : '선수 능력 저장에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  };

  const infoContent = (
    <TableScrollFade>
      <table aria-label="타격 지표">
        <thead><tr>{['타석', '타수', '안타', '타율', '출루율', '장타율', 'OPS'].map(label => <th key={label}>{label}</th>)}</tr></thead>
        <tbody><tr>{[stats.pa, atBats, hits, average, obp, slugging, obp + slugging].map((value, index) =>
          <td key={index}>{index < 3 ? value : value.toFixed(3)}</td>)}</tr></tbody>
      </table>
    </TableScrollFade>
  );

  return (
    <Div style={{ display: 'grid', gap: '12px' }}>
      <SearchSelect label="라인업 선수 검색" value={slot} onChange={setSelectedSlot} options={options} />
      <PlayerAbilityEditor key={player.id} stats={player.stats} onChange={updateBatter}
        infoContent={infoContent} infoLabel="요약 보기"
        runnerStats={runnerStats} common={common} runnerError={runnerError} onSave={save} canSave={!saving}
        onRunnerChange={stats => setRunnerProfiles(previous => ({ ...previous, [player.id]: stats }))} />
    </Div>
  );
}
