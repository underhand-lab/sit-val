import { useMemo } from 'react';
import { Button, Div, InputNumber, InputText } from '@shared/bridges/UIBridge';
import { FormRow } from '../../common/components/FormRow';
import { VisibilitySelect } from '../../common/components/VisibilitySelect';
import { StatusMessage } from '../../common/components/StatusMessage';
import { db } from '../../services/db';
import { getPlayerAffiliations } from '../../services/playerAffiliation';
import { useLoad } from '../hierarchy/useLoad';
import { SearchSelect } from '../search/SearchSelect';
import { EditorTabs } from '../visualizer/components/AbilityEditorTabs';
import { TeamSheetRow } from './TeamSheetRow';
import type { TeamPanelContext } from './TeamPanels';
import type { TeamForm } from './useTeamForm';

const loadLeagues = () => db.getAllYearlyLeagueRefs();
const loadPlayers = () => db.getAllYearlyPlayersWithNames();

export function TeamEditor({ team, teamForm }: { team: TeamPanelContext; teamForm: TeamForm }) {
  const { value, setValue, save, canEdit, canSave } = teamForm;
  const { data: leagues } = useLoad('leagues', loadLeagues);
  const { data: players, error } = useLoad('players', loadPlayers);
  const year = leagues?.find((league) => league.id === value.yearlyLeagueId)?.year ?? value.year;

  const leagueOptions = useMemo(() => [{ value: '', name: '선택 안함' }, ...[...(leagues ?? [])]
    .sort((a, b) => b.year - a.year)
    .map((league) => ({ value: league.id, year: league.year, name: league.name }))], [leagues]);
  const playerOptions = useMemo(() => {
    const affiliations = getPlayerAffiliations(players ?? []);
    const included = new Set(value.roster.map((player) => player.id));
    return (players ?? []).filter((player) => !included.has(player.id))
      .sort((a, b) => Number(b.year === year) - Number(a.year === year) || b.year - a.year || a.name.localeCompare(b.name))
      .map((player) => ({ value: player.id, year: player.year, league: player.leagueName, name: player.name, parent: affiliations.get(player.id) }));
  }, [players, value.roster, year]);

  const addPlayer = (playerId: string) => {
    const player = players?.find((candidate) => candidate.id === playerId);
    if (player) setValue((previous) => ({ ...previous, roster: [player, ...previous.roster] }));
  };
  const removePlayer = (playerId: string) =>
    setValue((previous) => ({ ...previous, roster: previous.roster.filter((player) => player.id !== playerId) }));

  const infoContent = (
    <Div style={{ display: 'grid', gap: '12px' }}>
      <FormRow label="팀 이름">
        <InputText value={value.name} onChange={(event) => setValue((previous) => ({ ...previous, name: event.target.value }))} />
      </FormRow>
      <FormRow label="연동 리그 설정">
        <SearchSelect label="리그 검색" value={value.yearlyLeagueId} options={leagueOptions}
          onChange={(yearlyLeagueId) => setValue((previous) => ({ ...previous, yearlyLeagueId }))} />
      </FormRow>
      {!value.yearlyLeagueId && <>
        <FormRow label="연도">
          <InputNumber value={value.year || ''} onChange={(event) => setValue((previous) => ({ ...previous, year: parseInt(event.target.value) || 0 }))} />
        </FormRow>
        <span style={{ fontSize: '13px', opacity: 0.7 }}>리그를 연동하지 않으면 팀원 성적의 평균을 리그 평균으로 씁니다.</span>
      </>}
      <FormRow label="공개 범위">
        <VisibilitySelect isPrivate={value.isPrivate} onChange={(isPrivate) => setValue((previous) => ({ ...previous, isPrivate }))} />
      </FormRow>
      <span style={{ fontSize: '13px', opacity: 0.7 }}>비공개로 하면 팀에 넣은 내 선수와 내 라인업도 비공개가 됩니다. 나와 서비스 운영자만 볼 수 있습니다.</span>
      <TeamSheetRow team={team} teamForm={teamForm} />
    </Div>
  );

  const rosterContent = (
    <Div style={{ display: 'grid', gap: '12px' }}>
      {error ? <StatusMessage title="선수 목록을 불러오지 못했습니다." description={error} tone="error" />
        : <SearchSelect label="추가할 선수 검색" value="" onChange={addPlayer} options={playerOptions} />}
      {value.roster.length === 0 ? <StatusMessage title="추가한 선수가 없습니다." /> : (
        <ul aria-label="팀 선수" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '4px 16px', margin: 0, padding: 0, listStyle: 'none' }}>
          {value.roster.map((player) => (
            <li key={player.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', margin: 0 }}>
              <span>{player.name} ({[player.year, player.leagueName].filter(Boolean).join(' ')})</span>
              <Button onClick={() => removePlayer(player.id)} aria-label={`${player.name} 빼기`} style={{ margin: 0 }}>빼기</Button>
            </li>
          ))}
        </ul>
      )}
    </Div>
  );

  if (!canEdit) return <StatusMessage title={canEdit === undefined ? '불러오는 중...' : '내가 만든 팀만 편집할 수 있습니다.'} />;

  return <EditorTabs label="팀 편집" onSave={() => save()} canSave={canSave} tabs={[
    { label: '기본 정보', content: infoContent },
    { label: `선수 ${value.roster.length}명`, content: rosterContent },
  ]} />;
}
