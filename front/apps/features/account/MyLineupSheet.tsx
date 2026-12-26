import { useState, type ReactNode } from 'react';
import { Button, Select } from '@shared/bridges/UIBridge';
import { FormRow } from '../../common/components/FormRow';
import { db } from '../../services/db';
import { useLoad } from '../hierarchy/useLoad';
import { LINEUP_TEMPLATE, parsePlayerSheet } from '../sheet/playerSheet';
import { describeSaved, downloadCsv, SheetUpload } from '../sheet/SheetUpload';

interface Props {
  heading: ReactNode;
  createButton: ReactNode;
  onSaved: () => void;
}

const loadMyTeams = async () => {
  const user = await db.getCurrentUser();
  if (!user) return [];
  return (await db.getAllYearlyTeamRefs()).filter(({ creatorId }) => creatorId === user.id).sort((a, b) => b.year - a.year);
};

/** 고른 내 팀에 파일의 선수와 타순으로 새 라인업을 만든다. */
export function MyLineupSheet({ heading, createButton, onSaved }: Props) {
  const [teamId, setTeamId] = useState('');
  const { data: teams, error } = useLoad('my-teams', loadMyTeams);

  const upload = async (rows: string[][]) => {
    if (error) return [`팀 목록을 불러오지 못했습니다. ${error}`];
    if (teams?.length === 0) return ['라인업을 넣을 내 팀이 없습니다. 팀을 먼저 만들어주세요.'];
    const team = teams?.find(({ id }) => id === teamId);
    if (!team) return ['라인업을 넣을 팀을 먼저 선택해주세요.'];

    const league = team.yearlyLeagueId ? await db.getYearlyLeagueById(team.yearlyLeagueId) : null;
    const parsed = parsePlayerSheet(rows, { kind: 'team', leagueStats: league?.stats });
    if (parsed.errors.length) return parsed.errors;
    if (!parsed.players.some(({ slot }) => slot)) return ['타순이 비어 있습니다. 1번부터 9번까지 채워주세요.'];
    const limitError = await db.explainPlayerLimit(parsed.players.filter(({ id }) => !id).length);
    if (limitError) return [limitError];

    await db.saveTeamSheet({
      teamId: team.id, name: team.name, year: team.year, yearlyLeagueId: team.yearlyLeagueId, players: parsed.players,
    });
    alert(`${team.name} 라인업을 추가했습니다.\n${describeSaved(parsed)}`);
    onSaved();
  };

  const teamOptions = [{ value: '', label: '팀 선택' }, ...(teams ?? []).map(({ id, name, year }) => ({ value: id, label: `${name} ${year}` }))];

  return (
    <SheetUpload heading={heading} onUpload={upload} options={<>
      <FormRow label="추가할 팀">
        <Select aria-label="라인업을 추가할 팀" options={teamOptions} value={teamId} onChange={(event) => setTeamId(event.target.value)} />
      </FormRow>
      <Button onClick={() => downloadCsv(LINEUP_TEMPLATE, '라인업 양식.csv')} style={{ margin: 0, justifySelf: 'start' }}>양식 받기</Button>
    </>}>
      {createButton}
    </SheetUpload>
  );
}
