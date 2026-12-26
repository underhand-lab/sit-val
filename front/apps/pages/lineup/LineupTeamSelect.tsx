import { useMemo } from 'react';
import { StatusMessage } from '../../common/components/StatusMessage';
import { userTeamLabel } from '../../features/hierarchy/trail';
import { useLoad } from '../../features/hierarchy/useLoad';
import { SearchSelect } from '../../features/search/SearchSelect';
import { db } from '../../services/db';
import type { YearlyTeamRef } from '../../services/db/hierarchyRepository';

const loadTeams = () => db.getAllYearlyTeamRefs();

export function LineupTeamSelect({ value, onSelect }: { value: string; onSelect: (team: YearlyTeamRef) => void }) {
  const { data: teams, error } = useLoad('teams', loadTeams);
  const options = useMemo(() => [...(teams ?? [])]
    .sort((a, b) => b.year - a.year || a.name.localeCompare(b.name))
    .map((team) => ({ value: team.id, year: team.year, league: team.league?.name, name: team.name, parent: userTeamLabel(team) })), [teams]);

  if (error) return <StatusMessage title="팀 목록을 불러오지 못했습니다." description={error} tone="error" />;
  return <SearchSelect label="팀 검색" value={value} options={options} onChange={(id) => {
    const team = teams?.find((candidate) => candidate.id === id);
    if (team) onSelect(team);
  }} />;
}
