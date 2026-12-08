import { useState, type Dispatch, type SetStateAction } from 'react';
import { Div, SearchableSelect } from '@shared/bridges/UIBridge';
import type { BatterStatsData } from '@sit-val/types/BatterStats';
import type { RunnerStats } from '@sit-val/types/RunnerStats';
import type { IndividualRunnerStats } from '@sit-val/types/IndividualRunnerStats';
import { PlayerAbilityEditor } from '../../features/player/components/PlayerAbilityEditor';
import { resolvePlayerRunnerStats } from '../../features/player/playerRunnerProfiles';
import { db } from '../../services/db';
import type { LineupPlayerDisplay } from '../hooks/useLineupPageModel';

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
    { value: String(slot), label: `${slot + 1}번 ${player.name} (${player.year})` },
  ]);
  const slot = options.find(option => option.value === selectedSlot)?.value ?? options[0]?.value;
  const player = slot === undefined ? undefined : currentLineupPlayers[Number(slot)];
  if (!player) return <p>라인업에 선수를 먼저 추가해주세요.</p>;

  const runnerStats = runnerProfiles[player.id] ?? resolvePlayerRunnerStats(player);
  const updateBatter = (stats: BatterStatsData) => {
    const update = (previous: LineupPlayerDisplay[]) => previous.map(candidate =>
      candidate.id === player.id ? { ...candidate, stats: { ...candidate.stats, ...stats } } : candidate);
    setAvailablePlayers(update);
    setCurrentLineupPlayers(update);
  };

  const save = async () => {
    setSaving(true);
    try {
      const { id } = await db.saveYearlyPlayer({
        id: player.id, playerId: player.playerId, year: player.year, yearlyLeagueId: player.yearlyLeagueId,
        yearlyTeamIds: player.yearlyTeamIds, stats: player.stats, runnerStats,
      });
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

  return (
    <Div style={{ display: 'grid', gap: '12px' }}>
      <SearchableSelect value={slot} onChange={setSelectedSlot} searchOptions={options}
        sections={[{ label: '라인업 선수', options }]} allowCustomValue={false} />
      <PlayerAbilityEditor key={player.id} stats={player.stats} onChange={updateBatter}
        runnerStats={runnerStats} common={common} onSave={save} canSave={!saving}
        onRunnerChange={stats => setRunnerProfiles(previous => ({ ...previous, [player.id]: stats }))} />
    </Div>
  );
}
