import { recordAnalysisEdit } from '../../services/recentAnalysisEdits';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Button, Div, InputNumber, SearchableSelect, vars } from '@shared/bridges/UIBridge';
import { EditorTabs } from '../../features/visualizer/components/AbilityEditorTabs';
import { db } from '../../services/db';
import { getPlayerAffiliations } from '../../services/playerAffiliation';
import { ListItemCard } from '../../common/components/ListItemCard';
import { useLineupOrderOptimizer } from './useLineupOrderOptimizer';
import { LineupPlayerDisplay } from '../hooks/useLineupPageModel';
import { BatterStatsData } from '@sit-val/types/BatterStats';
import type { RunnerStats } from '@sit-val/types/RunnerStats';
import type { IndividualRunnerStats } from '@sit-val/types/IndividualRunnerStats';
import { ExtendedBatterStats, Player, YearlyPlayer } from '@packages/sit-val/types/Database';


interface LineupInlineEditorProps {
  lineupName: string;
  setLineupName: (val: string) => void;
  selectedYear: number;
  setSelectedYear: (val: number) => void;
  availablePlayers: LineupPlayerDisplay[];
  setAvailablePlayers: React.Dispatch<React.SetStateAction<LineupPlayerDisplay[]>>;
  currentLineupPlayers: LineupPlayerDisplay[];
  setCurrentLineupPlayers: React.Dispatch<React.SetStateAction<LineupPlayerDisplay[]>>;
  lineupOrder: string[];
  setLineupOrder: React.Dispatch<React.SetStateAction<string[]>>;
  lineupRunnerStats: RunnerStats;
  runnerProfiles: Record<string, IndividualRunnerStats>;
  handleSave: () => Promise<void>;
  isSaveDisabled: boolean;
}

export const LineupInlineEditor: React.FC<LineupInlineEditorProps> = ({
  lineupName,
  setLineupName,
  selectedYear,
  setSelectedYear,
  availablePlayers,
  setAvailablePlayers,
  currentLineupPlayers,
  setCurrentLineupPlayers,
  lineupOrder,
  setLineupOrder,
  lineupRunnerStats,
  runnerProfiles,
  handleSave,
  isSaveDisabled,
}) => {
  const [activeSlotIndex, setActiveSlotIndex] = useState<number | null>(null);
  const [newPlayerName, setNewPlayerName] = useState('');
  const [allSearchablePlayers, setAllSearchablePlayers] = useState<LineupPlayerDisplay[]>([]);

  useEffect(() => {
    db.getAllYearlyPlayersWithNames().then((data) => {
      setAllSearchablePlayers(data.sort((a, b) => b.year - a.year));
    });
  }, []);

  const affiliations = useMemo(() => getPlayerAffiliations(allSearchablePlayers), [allSearchablePlayers]);
  const searchablePlayerOptions = useMemo(() =>
    allSearchablePlayers.map((player) => ({
      label: [player.year, player.name, affiliations.get(player.id)].filter(Boolean).join(' '),
      value: player.id,
    }))
  , [affiliations, allSearchablePlayers]);

  const handleSelectPlayer = (selectedPlayer: LineupPlayerDisplay) => {
    if (activeSlotIndex === null) return;

    setAvailablePlayers((prev) => {
      if (prev.find((player) => player.id === selectedPlayer.id)) return prev;
      return [...prev, selectedPlayer];
    });

    const nextOrder = [...lineupOrder];
    nextOrder[activeSlotIndex] = selectedPlayer.id;
    setLineupOrder(nextOrder);
    setCurrentLineupPlayers((prev) => prev.map((player, index) => index === activeSlotIndex ? selectedPlayer : player));
    setActiveSlotIndex(null);
  };

  const handleSelectSearchablePlayerId = useCallback((yearlyPlayerId: string) => {
    const selectedPlayer = allSearchablePlayers.find((player) => player.id === yearlyPlayerId);
    if (!selectedPlayer) return;
    handleSelectPlayer(selectedPlayer);
  }, [allSearchablePlayers, handleSelectPlayer]);

  const handleCreateAndSelectNewPlayer = async () => {
    if (activeSlotIndex === null) return;
    try {
      const nameToUse = newPlayerName.trim() || `새 선수 ${Date.now()}`;
      const newPlayerId = `new-player-${Date.now()}`;
      const user = await db.getCurrentUser();
      if (!user) throw new Error('로그인이 필요합니다.');
      const leagues = (await db.getYearlyLeagues('league-kbo')).filter((season) => season.year === selectedYear);
      const league = leagues.find((season) => !season.creatorId) ?? leagues.find((season) => season.creatorId === user.id);
      if (!league) throw new Error(`${selectedYear}년 기본 리그나 내 리그 기록이 없습니다. 리그를 먼저 만들어주세요.`);
      await db.addPlayer({ id: newPlayerId, name: nameToUse } as Player);
      const defaultStats: BatterStatsData = { '1B': 0, '2B': 0, '3B': 0, hr: 0, bb: 0, so: 0, go: 0, fo: 0, sf: 0, sh: 0, hbp: 0 };
      const newYearlyPlayer: YearlyPlayer & { name: string } = {
        id: `${newPlayerId}-${selectedYear}-${Date.now()}`,
        playerId: newPlayerId,
        name: nameToUse,
        year: selectedYear,
        yearlyLeagueId: league.id,
        yearlyTeamIds: [],
        stats: { ...defaultStats, pa: 0, r: 0, rbi: 0 } as ExtendedBatterStats,
        creatorId: user.id,
      };
      const { id } = await db.saveYearlyPlayer(newYearlyPlayer);
      recordAnalysisEdit('/player', id);
      handleSelectPlayer({ ...newYearlyPlayer, id });
    } catch (error) {
      alert(error instanceof Error ? error.message : '임시 선수 추가에 실패했습니다.');
    }
  };

  const applyOrder = (order: number[]) => {
    setLineupOrder((previous) => order.map((from) => previous[from]));
    setCurrentLineupPlayers((previous) => order.map((from) => previous[from]));
    setActiveSlotIndex(null);
  };
  const optimizer = useLineupOrderOptimizer({
    players: currentLineupPlayers, runnerStats: lineupRunnerStats, runnerProfiles, onApply: applyOrder,
  });

  const infoContent = (
    <Div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
      <Div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: '220px' }}>
        <label style={{ minWidth: '88px' }}>라인업 이름</label>
        <InputNumber type="text" value={lineupName} onChange={(e) => setLineupName(e.target.value)} />
      </Div>
      <Div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: '220px' }}>
        <label style={{ minWidth: '88px' }}>연도</label>
        <InputNumber value={selectedYear} onChange={(e) => setSelectedYear(parseInt(e.target.value))} />
      </Div>
    </Div>
  );

  const lineupContent = (
    <Div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      {lineupOrder.map((_, idx) => {
        const player = currentLineupPlayers[idx];
        const isEditingSlot = activeSlotIndex === idx;

        return (
          <Div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <ListItemCard style={{ padding: '12px', borderRadius: '10px' }}>
              <Div style={{ display: 'flex', alignItems: 'center', gap: '15px', flex: 1 }}>
                <Div style={{
                  backgroundColor: vars.secondary,
                  color: 'white',
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '13px',
                  fontWeight: 'bold',
                  flexShrink: 0
                }}>{idx + 1}</Div>
                <Div style={{ flex: 1, display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                  <span style={{ fontSize: '16px', fontWeight: 600, color: vars.text }}>{player?.name || '선수 선택'}</span>
                  <span style={{ fontSize: '12px', opacity: 0.5 }}>({player?.year || selectedYear})</span>
                </Div>
              </Div>
              <Div style={{ display: 'flex', gap: '8px', marginLeft: '10px' }}>
                <Button onClick={() => {
                  setActiveSlotIndex(isEditingSlot ? null : idx);
                  setNewPlayerName('');
                }}>
                  {isEditingSlot ? '선택 닫기' : '선수 지정'}
                </Button>
              </Div>
            </ListItemCard>

            {isEditingSlot ? (
              <Div style={{ border: `1px solid ${vars.surface}`, borderRadius: '10px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <SearchableSelect
                  value={currentLineupPlayers[idx]?.id || ''}
                  onChange={handleSelectSearchablePlayerId}
                  sections={[{ label: '선수 목록', options: searchablePlayerOptions }]}
                  searchOptions={searchablePlayerOptions}
                  searchResultsLabel="검색 결과"
                  placeholder="선수 이름 또는 연도 검색..."
                  allowCustomValue={false}
                  renderOption={(option) => {
                    const searchPlayer = allSearchablePlayers.find((player) => player.id === option.value);
                    if (!searchPlayer) return option.label;
                    return (
                      <Div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                        <Div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <Div style={{ backgroundColor: vars.surface, padding: '4px 8px', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold', color: vars.primary }}>
                            {searchPlayer.year}
                          </Div>
                          <span style={{ fontSize: '16px', fontWeight: 600, color: vars.text }}>{searchPlayer.name}</span>
                          <span style={{ fontSize: '12px', color: vars.text, opacity: 0.6 }}>{affiliations.get(searchPlayer.id)}</span>
                        </Div>
                        <span style={{ fontSize: '11px', color: vars.text, opacity: 0.4 }}>{searchPlayer.id.split('-')[0]}...</span>
                      </Div>
                    );
                  }}
                />
                <Div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                  <Button onClick={handleCreateAndSelectNewPlayer}>임시 선수 추가</Button>
                </Div>
              </Div>
            ) : null}
          </Div>
        );
      })}
    </Div>
  );

  return (
    <EditorTabs label="라인업 정보 편집" initialTabIndex={1} onSave={handleSave} canSave={!isSaveDisabled} tabs={[
      { label: '기본 정보', content: infoContent },
      { label: '라인업', action: optimizer.button, content: (
        <Div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {optimizer.outcome}
          {lineupContent}
        </Div>
      ) },
    ]} />
  );
};
