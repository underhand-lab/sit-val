const ROSTER_LINK_PREFIX = 'roster-';

/** 팀이 선수를 넣은 연결의 id 형식. 선수 본인의 소속 연결과 구분한다. */
export const ROSTER_LINK_PATTERN = `${ROSTER_LINK_PREFIX}%`;

export const createRosterLinkId = (yearlyTeamId: string, yearlyPlayerId: string) =>
  `${ROSTER_LINK_PREFIX}${yearlyTeamId}-${yearlyPlayerId}`;

/** 팀이 넣은 연결은 팀과 선수의 작성자가 같을 때만 선수의 소속으로 친다. */
export function isOwnAffiliation(link: Record<string, any>, playerCreatorId: string | null) {
  if (!link.id.startsWith(ROSTER_LINK_PREFIX)) return true;
  return Boolean(playerCreatorId) && link.team_seasons?.creator_id === playerCreatorId;
}
