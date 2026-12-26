import React, { useMemo, useState } from 'react';
import { db } from '../../../services/db';
import type { NamedYearlyPlayer } from '../../../services/db/playerDataProvider';
import { getPlayerAffiliations } from '../../../services/playerAffiliation';
import { useLoad } from '../../hierarchy/useLoad';
import { SearchSelect } from '../../search/SearchSelect';
import { Div, H3, vars } from '@shared/bridges/UIBridge';
import { BatterStatsData, BatterStats } from '@sit-val-core/types/BatterStats';
import { RECalculationResult } from '../api/re-league';
import { calculateCustomWOBA, calculateCustomWRAAPlus, type WOBAWeights } from '@sit-val-core/lib/sabermetrics/calc';

interface PersonalVisualizerProps {
  data: [RECalculationResult, WOBAWeights, number, number, number] | null;
  batterStats?: BatterStatsData;
  yearlyLeagueId?: string;
}

const NO_PLAYERS: NamedYearlyPlayer[] = [];

const PersonalVisualizer: React.FC<PersonalVisualizerProps> = ({ data, batterStats: propsBatterStats, yearlyLeagueId }) => {
  const [selectedPlayerId, setSelectedPlayerId] = useState('');
  const { data: loadedPlayers, error, isLoading } = useLoad(yearlyLeagueId, db.getPlayersByLeague, { keep: true });
  const players = loadedPlayers ?? NO_PLAYERS;

  const playerOptions = useMemo(() => {
    const affiliations = getPlayerAffiliations(players);
    return players.map((player) => ({ value: player.id, year: player.year, league: player.leagueName, name: player.name, parent: affiliations.get(player.id) }));
  }, [players]);
  const selectedPlayer = players.find(player => player.id === selectedPlayerId);
  const stats = useMemo(() => selectedPlayer ? new BatterStats(selectedPlayer.stats) : null, [selectedPlayer]);

  if (!selectedPlayer) return (
    <Div style={{ padding: '16px', display: 'grid', gap: '12px' }}>
      <H3 style={{ margin: 0 }}>개인 타격 가치</H3>
      <SearchSelect label="선수 검색" value={selectedPlayerId} onChange={setSelectedPlayerId} options={playerOptions} />
      {!isLoading && players.length === 0 && <p style={{ margin: 0, color: vars.text, opacity: 0.7, fontSize: '0.9em' }}>{error ? '선수를 불러오지 못했습니다.' : '이 리그에 등록된 선수가 없습니다.'}</p>}
    </Div>
  );
  if (!data || !data[0] || !data[1] || !stats) return null;
  const [ret, weights, lgWobaRaw, wOBAScale, runPerPa] = data;

  const personalWoba = calculateCustomWOBA(weights, stats);
  const personalWobaScaled = personalWoba * wOBAScale;
  const wraa = (personalWoba - lgWobaRaw) * stats.pa;
  const wraaCustom = calculateCustomWRAAPlus(stats, ret.runValue);

  const calculateWrcPlus = (currentWraa: number, currentRunPerPa: number) => {
    if (!stats.pa || !currentRunPerPa) return 0;
    return ((currentWraa / stats.pa) / currentRunPerPa + 1) * 100;
  };

  const wrcPlus = calculateWrcPlus(wraa, runPerPa);
  const customRunPerPa = Array.isArray(ret['R_PA_Custom']) ? ret['R_PA_Custom'][0] : ret['R_PA_Custom'];
  const wrcPlusCustom = calculateWrcPlus(wraaCustom, customRunPerPa || 0);

  return (
    <Div className="result-personal">
      <H3 style={{ margin: '0 0 10px 0' }}>개인 타격 가치 · {selectedPlayer.name}</H3>
      <SearchSelect label="선수 검색" value={selectedPlayerId} onChange={setSelectedPlayerId} options={playerOptions} />
      <Div style={{display: 'flex', flexDirection: 'column', gap: '20px', padding: '20px'}}>
        <Div>
          <Div style={{ padding: '10px', display: 'flex', justifyContent: 'space-around', alignItems: 'center', textAlign: 'center' }}>
            <Div style={{ flex: 1 }}>
              <span style={{ fontSize: '0.85em', display: 'block', marginBottom: '5px' }}>가중 출루율 (wOBA)</span>
              <Div style={{ fontSize: '1.6em', fontWeight: 'bold', color: '#e74c3c' }}>
                {personalWobaScaled.toFixed(3)}
              </Div>
            </Div>
            <Div style={{ height: '40px', width: '1px', background: '#ddd' }}></Div>
            <Div style={{ flex: 1 }}>
              <span style={{ fontSize: '0.85em', display: 'block', marginBottom: '5px' }}>득점 창출력 (wRC+)</span>
              <Div style={{ fontSize: '1.6em', fontWeight: 'bold', color: vars.primary }}>
                {Math.round(wrcPlus)}
              </Div>
            </Div>
          </Div>
        </Div>

        <Div>
          <Div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px' }}>
            <Div style={{ textAlign: 'center', padding: '10px', borderRight: `1px solid ${vars.surface}` }}>
              <span style={{ fontSize: '0.8em' }}>wRAA (표준)</span>
              <Div style={{ fontSize: '1.2em', fontWeight: 'bold', color: wraa >= 0 ? '#e74c3c' : '#3498db' }}>
                {wraa > 0 ? '+' : ''}{wraa.toFixed(2)}
              </Div>
            </Div>
            <Div style={{ textAlign: 'center', padding: '10px' }}>
              <span style={{ fontSize: '0.8em' }}>wRAA (커스텀)</span>
              <Div style={{ fontSize: '1.2em', fontWeight: 'bold', color: wraaCustom >= 0 ? '#e74c3c' : '#3498db' }}>
                {wraaCustom > 0 ? '+' : ''}{wraaCustom.toFixed(2)}
              </Div>
            </Div>
            <Div style={{ textAlign: 'center', padding: '10px', borderRight: `1px solid ${vars.surface}`, borderTop: `1px solid ${vars.surface}` }}>
              <span style={{ fontSize: '0.8em', }}>wRC+ (커스텀)</span>
              <Div style={{ fontSize: '1.2em', fontWeight: 'bold', color: vars.primary }}>
                {Math.round(wrcPlusCustom)}
              </Div>
            </Div>
            <Div style={{ textAlign: 'center', padding: '10px', borderTop: `1px solid ${vars.surface}` }}>
              <span style={{ fontSize: '0.8em', }}>타석당 득점 가치</span>
              <Div style={{ fontSize: '1.2em', fontWeight: 'bold', color: vars.primary }}>
                {(wraaCustom / (stats.pa || 1)).toFixed(3)}
              </Div>
            </Div>
          </Div>
        </Div>
      </Div>
    </Div>
  );
};

export default PersonalVisualizer;
