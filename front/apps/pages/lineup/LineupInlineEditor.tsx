import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Button, Div, InputNumber, SearchableSelect, vars } from '@shared/bridges/UIBridge';
import { db } from '../../services/db';
import { ListItemCard } from '../../common/components/ListItemCard';
import { LineupPlayerDisplay } from '../hooks/useLineupPageModel';
import { BatterStatsData } from '@sit-val/types/BatterStats';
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

  const searchablePlayerOptions = useMemo(() =>
    allSearchablePlayers.map((player) => ({
      label: `${player.year} ${player.name}`,
      value: player.id,
    }))
  , [allSearchablePlayers]);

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
    const nameToUse = newPlayerName.trim() || `새 선수 ${Date.now()}`;
    const newPlayerId = `new-player-${Date.now()}`;
    await db.addPlayer({ id: newPlayerId, name: nameToUse } as Player);
    const user = await db.getCurrentUser();
    const defaultStats: BatterStatsData = { '1B': 0, '2B': 0, '3B': 0, hr: 0, bb: 0, so: 0, go: 0, fo: 0, sf: 0, sh: 0, hbp: 0 };
    const newYearlyPlayer: YearlyPlayer & { name: string } = {
      id: `${newPlayerId}-${selectedYear}-${Date.now()}`,
      playerId: newPlayerId,
      name: nameToUse,
      year: selectedYear,
      yearlyTeamIds: [],
      stats: { ...defaultStats, pa: 0, r: 0, rbi: 0 } as ExtendedBatterStats,
      creatorId: user?.id || 'unknown',
    };
    await db.saveYearlyPlayer(newYearlyPlayer);
    setAvailablePlayers((prev) => [...prev, newYearlyPlayer as LineupPlayerDisplay]);
    handleSelectPlayer(newYearlyPlayer as LineupPlayerDisplay);
  };

  return (
    <Div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <Div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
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
        <Div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Button onClick={handleSave} disabled={isSaveDisabled}>저장</Button>
        </Div>
      </Div>

      <Div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <strong>타순 설정</strong>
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
                    {isEditingSlot ? '선택 닫기' : '선수 추가'}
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
    </Div>
  );
};
