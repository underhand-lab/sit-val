import { useMemo } from 'react';
import { Button, Div, InputText, SearchableSelect } from '@shared/bridges/UIBridge';
import { StatusMessage } from '../../common/components/StatusMessage';
import { db } from '../../services/db';
import { getPlayerAffiliations } from '../../services/playerAffiliation';
import { leagueLabel } from '../hierarchy/trail';
import { useLoad } from '../hierarchy/useLoad';
import { EditorTabs } from '../visualizer/components/AbilityEditorTabs';
import type { TeamForm } from './useTeamForm';

const loadLeagues = () => db.getAllYearlyLeagueRefs();
const loadPlayers = () => db.getAllYearlyPlayersWithNames();

export function TeamEditor({ teamForm }: { teamForm: TeamForm }) {
  const { value, setValue, save, canEdit, canSave } = teamForm;
  const { data: leagues } = useLoad('leagues', loadLeagues);
  const { data: players, error } = useLoad('players', loadPlayers);
  const year = leagues?.find((league) => league.id === value.yearlyLeagueId)?.year;

  const leagueOptions = useMemo(() => [...(leagues ?? [])]
    .sort((a, b) => b.year - a.year)
    .map((league) => ({ label: leagueLabel(league), value: league.id })), [leagues]);
  const playerOptions = useMemo(() => {
    const affiliations = getPlayerAffiliations(players ?? []);
    const included = new Set(value.roster.map((player) => player.id));
    return (players ?? []).filter((player) => !included.has(player.id))
      .sort((a, b) => Number(b.year === year) - Number(a.year === year) || b.year - a.year || a.name.localeCompare(b.name))
      .map((player) => ({ label: [player.year, player.name, affiliations.get(player.id)].filter(Boolean).join(' '), value: player.id }));
  }, [players, value.roster, year]);

  const addPlayer = (playerId: string) => {
    const player = players?.find((candidate) => candidate.id === playerId);
    if (player) setValue((previous) => ({ ...previous, roster: [player, ...previous.roster] }));
  };
  const removePlayer = (playerId: string) =>
    setValue((previous) => ({ ...previous, roster: previous.roster.filter((player) => player.id !== playerId) }));

  const infoContent = (
    <Div style={{ display: 'grid', gap: '12px' }}>
      <Div style={{ display: 'grid', gap: '8px' }}>
        <label htmlFor="team-name">팀 이름</label>
        <InputText id="team-name" value={value.name} onChange={(event) => setValue((previous) => ({ ...previous, name: event.target.value }))} />
      </Div>
      <Div style={{ display: 'grid', gap: '8px' }}>
        <label>리그</label>
        <SearchableSelect value={value.yearlyLeagueId} onChange={(yearlyLeagueId: string) => setValue((previous) => ({ ...previous, yearlyLeagueId }))}
          sections={[{ label: '리그 목록', options: leagueOptions }]} searchOptions={leagueOptions} searchResultsLabel="검색 결과"
          placeholder="리그 검색 (연도 또는 이름)..." allowCustomValue={false} />
      </Div>
    </Div>
  );

  const rosterContent = (
    <Div style={{ display: 'grid', gap: '12px' }}>
      {error ? <StatusMessage title="선수 목록을 불러오지 못했습니다." description={error} tone="error" />
        : <SearchableSelect key={value.roster.length} value="" onChange={addPlayer}
          sections={[{ label: '선수 목록', options: playerOptions }]} searchOptions={playerOptions} searchResultsLabel="검색 결과"
          placeholder="추가할 선수 이름 또는 연도 검색..." allowCustomValue={false} />}
      {value.roster.length === 0 ? <StatusMessage title="추가한 선수가 없습니다." /> : (
        <ul aria-label="팀 선수" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '4px 16px', margin: 0, padding: 0, listStyle: 'none' }}>
          {value.roster.map((player) => (
            <li key={player.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', margin: 0 }}>
              <span>{player.name} ({player.year})</span>
              <Button onClick={() => removePlayer(player.id)} aria-label={`${player.name} 빼기`} style={{ margin: 0 }}>빼기</Button>
            </li>
          ))}
        </ul>
      )}
    </Div>
  );

  if (!canEdit) return <StatusMessage title={canEdit === undefined ? '불러오는 중...' : '내가 만든 팀만 편집할 수 있습니다.'} />;

  return <EditorTabs label="팀 편집" onSave={save} canSave={canSave} tabs={[
    { label: '기본 정보', content: infoContent },
    { label: `선수 ${value.roster.length}명`, content: rosterContent },
  ]} />;
}
