import { recordAnalysisEdit } from '../../services/recentAnalysisEdits';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Button, Div, InputNumber, vars } from '@shared/bridges/UIBridge';
import { SearchSelect } from '../../features/search/SearchSelect';
import { EditorTabs } from '../../features/visualizer/components/AbilityEditorTabs';
import { db } from '../../services/db';
import { createDraftPlayer } from '../../services/draftPlayers';
import type { YearlyTeamRef } from '../../services/db/hierarchyRepository';
import { getPlayerAffiliations } from '../../services/playerAffiliation';
import { FormRow } from '../../common/components/FormRow';
import { ListItemCard } from '../../common/components/ListItemCard';
import { swapItems, useDragSwap } from './useDragSwap';
import { LineupCommonRunner, type CommonRunnerEditing } from './LineupCommonRunner';
import { LineupTeamSelect } from './LineupTeamSelect';
import { useLineupOrderOptimizer } from './useLineupOrderOptimizer';
import { LineupPlayerDisplay } from '../hooks/useLineupPageModel';
import { BatterStatsData } from '@sit-val-core/types/BatterStats';
import type { RunnerStats } from '@sit-val-core/types/RunnerStats';
import type { IndividualRunnerStats } from '@sit-val-core/types/IndividualRunnerStats';
import { ExtendedBatterStats, Player, YearlyPlayer } from '@packages/sit-val/types/Database';


interface LineupInlineEditorProps {
  yearlyTeamId?: string;
  /** 있으면 저장할 팀을 고를 수 있다. */
  onSelectTeam?: (team: YearlyTeamRef) => void;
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
  commonRunner: CommonRunnerEditing;
  runnerProfiles: Record<string, IndividualRunnerStats>;
  handleSave: () => Promise<void>;
  isSaveDisabled: boolean;
}

export const LineupInlineEditor: React.FC<LineupInlineEditorProps> = ({
  yearlyTeamId,
  onSelectTeam,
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
  commonRunner,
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
      value: player.id, year: player.year, league: player.leagueName, name: player.name, parent: affiliations.get(player.id),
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
      const defaultStats: BatterStatsData = { '1B': 0, '2B': 0, '3B': 0, hr: 0, bb: 0, so: 0, go: 0, fo: 0, sf: 0, sh: 0, hbp: 0 };
      if (!user) {
        handleSelectPlayer(createDraftPlayer(nameToUse, selectedYear, defaultStats));
        return;
      }
      await db.addPlayer({ id: newPlayerId, name: nameToUse } as Player);
      const newYearlyPlayer: YearlyPlayer & { name: string } = {
        id: `${newPlayerId}-${selectedYear}-${Date.now()}`,
        playerId: newPlayerId,
        name: nameToUse,
        year: selectedYear,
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

  const swapPlayers = (from: number, to: number) => {
    if (to < 0 || to >= lineupOrder.length) return;
    setLineupOrder((previous) => swapItems(previous, from, to));
    setCurrentLineupPlayers((previous) => swapItems(previous, from, to));
    setActiveSlotIndex(null);
  };
  const applyOrder = (order: number[]) => {
    setLineupOrder((previous) => order.map((from) => previous[from]));
    setCurrentLineupPlayers((previous) => order.map((from) => previous[from]));
    setActiveSlotIndex(null);
  };
  const optimizer = useLineupOrderOptimizer({
    players: currentLineupPlayers, runnerStats: lineupRunnerStats, runnerProfiles, onApply: applyOrder,
  });
  const { listRef, start, contentStyle, isDragging } = useDragSwap(swapPlayers);

  const infoContent = (
    <Div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
      <FormRow label="라인업 이름">
        <InputNumber type="text" value={lineupName} onChange={(e) => setLineupName(e.target.value)} />
      </FormRow>
      {onSelectTeam && <FormRow label="팀">
        <LineupTeamSelect value={yearlyTeamId ?? ''} onSelect={onSelectTeam} />
      </FormRow>}
      <FormRow label="연도">
        <InputNumber value={selectedYear} onChange={(e) => setSelectedYear(parseInt(e.target.value))} />
      </FormRow>
    </Div>
  );

  const lineupContent = (
    <Div ref={listRef} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      {lineupOrder.map((_, idx) => {
        const player = currentLineupPlayers[idx];
        const isEditingSlot = activeSlotIndex === idx;

        return (
          <Div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <Div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ width: '16px', textAlign: 'center', flexShrink: 0 }}>{idx + 1}</span>
              <Div style={{ flex: 1, minWidth: 0, ...contentStyle(idx) }}>
                <ListItemCard style={{ padding: '12px', borderRadius: '10px', cursor: 'default' }}>
                  <Div
                    onPointerDown={(event) => { if (event.pointerType === 'mouse') start(event, idx); }}
                    style={{ display: 'flex', alignItems: 'center', gap: '15px', flex: 1, cursor: isDragging ? 'grabbing' : 'grab', userSelect: 'none' }}
                  >
                    <button
                      type="button"
                      aria-label={`${idx + 1}번 ${player?.name ?? '선수'} 자리 바꾸기`}
                      title="끌거나 위아래 방향키로 선수 맞바꾸기"
                      onPointerDown={(event) => { event.stopPropagation(); start(event, idx); }}
                      onKeyDown={(event) => {
                        if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
                        event.preventDefault();
                        const to = idx + (event.key === 'ArrowUp' ? -1 : 1);
                        swapPlayers(idx, to);
                        listRef.current?.children[to]?.querySelector('button')?.focus();
                      }}
                      style={{ margin: 0, padding: '4px 8px', background: 'transparent', color: 'inherit', cursor: 'inherit', touchAction: 'none' }}
                    >
                      <svg aria-hidden="true" width="12" height="18" viewBox="0 0 12 18" fill="currentColor" style={{ display: 'block' }}>
                        {[3, 9, 15].flatMap((y) => [3, 9].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.5" />))}
                      </svg>
                    </button>
                    <Div style={{ flex: 1, display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                      <span style={{ fontSize: '16px', fontWeight: 600, color: vars.text }}>{player?.name || '선수 선택'}</span>
                      <span style={{ fontSize: '12px', opacity: 0.5 }}>({[player?.year || selectedYear, player?.leagueName].filter(Boolean).join(' ')})</span>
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
              </Div>
            </Div>

            {isEditingSlot ? (
              <Div style={{ border: `1px solid ${vars.surface}`, borderRadius: '10px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <SearchSelect label="선수 검색" value={currentLineupPlayers[idx]?.id || ''} onChange={handleSelectSearchablePlayerId} options={searchablePlayerOptions} />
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
      { label: '라인업', action: optimizer.buttons, content: (
        <Div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {optimizer.outcome}
          {lineupContent}
        </Div>
      ) },
      { label: '공통 주루', content: <LineupCommonRunner {...commonRunner} />, action: (
        <Button onClick={() => commonRunner.setOverrides({})} disabled={Object.keys(commonRunner.overrides).length === 0}>기준값으로 되돌리기</Button>
      ) },
    ]} />
  );
};
