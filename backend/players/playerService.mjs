const BATTER_KEYS = ['1B', '2B', '3B', 'hr', 'bb', 'hbp', 'so', 'go', 'fo', 'sf', 'sh', 'r', 'rbi'];

function transformBatterStats(row) {
  if (!row) return null;
  const stats = {};
  const rest = { ...row };
  BATTER_KEYS.forEach((key) => {
    if (key in rest) {
      stats[key] = rest[key];
      delete rest[key];
    }
  });
  return { ...rest, stats };
}

function pickBatterStats(stats) {
  const source = stats ?? {};
  return Object.fromEntries(BATTER_KEYS.flatMap((key) => key in source ? [[key, source[key]]] : []));
}

function mapPlayerSeason(row, name, teamIds = [], teamNames = [], rosterTeamIds = teamIds) {
  const item = transformBatterStats(row);
  if (!item) return null;
  return {
    id: item.id,
    playerId: item.player_id,
    name: name || item.name || '알 수 없음',
    yearlyTeamIds: teamIds,
    rosterTeamIds,
    teamNames,
    year: item.year,
    yearlyLeagueId: item.league_season_id,
    stats: item.stats,
    runnerStats: row.runner_stats ?? null,
    creatorId: item.creator_id || '',
  };
}

async function rows(query) {
  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

const PAGE_SIZE = 1000;
const ID_CHUNK_SIZE = 300;

async function allRows(fetchPage) {
  const result = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const page = await rows(fetchPage(from, from + PAGE_SIZE - 1));
    result.push(...page);
    if (page.length < PAGE_SIZE) return result;
  }
}

async function byIds(client, table, column, ids, fields) {
  const unique = [...new Set(ids)];
  const chunks = Array.from({ length: Math.ceil(unique.length / ID_CHUNK_SIZE) },
    (_, index) => unique.slice(index * ID_CHUNK_SIZE, (index + 1) * ID_CHUNK_SIZE));
  return (await Promise.all(chunks.map((chunk) => rows(client.from(table).select(fields).in(column, chunk))))).flat();
}

async function related(client, seasons) {
  const [players, teams] = await Promise.all([
    byIds(client, 'players', 'id', seasons.map((row) => row.player_id), 'id, name'),
    byIds(client, 'player_team_seasons', 'player_season_id', seasons.map((row) => row.id), 'id, player_season_id, team_season_id, team_seasons(creator_id, teams(name))'),
  ]);
  const names = new Map(players.map((player) => [player.id, player.name]));
  const links = new Map();
  teams.forEach((link) => links.set(link.player_season_id, [...(links.get(link.player_season_id) || []), link]));
  return seasons.map((row) => {
    const linked = links.get(row.id) || [];
    const own = linked.filter((link) => !link.id.startsWith('roster-')
      || (row.creator_id && link.team_seasons?.creator_id === row.creator_id));
    return mapPlayerSeason(row, names.get(row.player_id), own.map((link) => link.team_season_id),
      own.map((link) => link.team_seasons?.teams?.name).filter(Boolean), linked.map((link) => link.team_season_id));
  }).filter(Boolean);
}

async function isSharedPlayer(client, playerId, userId) {
  const [players, seasons] = await Promise.all([
    rows(client.from('players').select('*').eq('id', playerId)),
    rows(client.from('player_seasons').select('creator_id').eq('player_id', playerId)),
  ]);
  return players.some((player) => 'creator_id' in player && player.creator_id !== userId)
    || seasons.some((season) => season.creator_id !== userId);
}

async function requireUser(client, accessToken) {
  const { data: { user }, error } = await client.auth.getUser(accessToken);
  if (error || !user) {
    const failure = new Error('로그인이 필요합니다.');
    failure.status = 401;
    throw failure;
  }
  return user;
}

export async function handlePlayerOperation(client, operation, args = {}, accessToken) {
  switch (operation) {
    case 'getYearlyPlayerById': {
      const data = await rows(client.from('player_seasons').select('*').eq('id', args.id).limit(1));
      if (!data[0]) return null;
      return (await related(client, data))[0];
    }
    case 'saveYearlyPlayer': {
      const user = await requireUser(client, accessToken);
      const { name, yearlyTeamIds = [], runnerStats } = args.data;
      if (!args.data.yearlyLeagueId) throw new Error('연동 리그를 선택한 뒤 저장해주세요.');
      const existing = args.data.id ? await handlePlayerOperation(client, 'getYearlyPlayerById', { id: args.data.id }) : null;
      const currentPlayerId = existing?.playerId ?? args.data.playerId;
      const renamed = Boolean(existing && name && name !== existing.name);
      const splitPlayer = renamed && await isSharedPlayer(client, currentPlayerId, user.id);
      const playerId = splitPlayer ? `player-${crypto.randomUUID()}` : currentPlayerId;
      const savePlayerName = async () => {
        if (!name) return;
        const { error } = await client.from('players').upsert({ id: playerId, name });
        if (error) throw error;
      };
      if (!existing || splitPlayer) await savePlayerName();
      const payload = {
        ...pickBatterStats(args.data.stats), player_id: playerId, year: args.data.year,
        league_season_id: args.data.yearlyLeagueId, creator_id: user.id,
        ...(runnerStats === undefined ? {} : { runner_stats: runnerStats }),
      };
      const ownsExisting = existing?.creatorId === user.id;
      const targetId = ownsExisting ? args.data.id : `${playerId}-${args.data.year}-${Date.now()}`;
      const write = ownsExisting
        ? client.from('player_seasons').update(payload).eq('id', targetId).eq('creator_id', user.id)
        : client.from('player_seasons').insert([{ ...payload, id: targetId }]);
      const { error } = await write;
      if (error?.code === '23505') throw new Error('같은 선수와 연도의 기록이 이미 있어 저장할 수 없습니다. 연도를 바꾸거나 이름을 바꿔 새 선수로 저장해주세요.');
      if (error) throw error;
      if (renamed && !splitPlayer) await savePlayerName();
      const { error: deleteError } = await client.from('player_team_seasons').delete()
        .eq('player_season_id', targetId).not('id', 'like', 'roster-%');
      if (deleteError) throw deleteError;
      if (yearlyTeamIds.length) {
        const links = yearlyTeamIds.map((teamSeasonId, index) => ({
          id: `${targetId}-${index}`, player_season_id: targetId, team_season_id: teamSeasonId,
        }));
        const { error: insertError } = await client.from('player_team_seasons')
          .upsert(links, { onConflict: 'player_season_id,team_season_id' });
        if (insertError) throw insertError;
      }
      return { mode: ownsExisting ? 'modify' : 'fork', id: targetId };
    }
    case 'deleteYearlyPlayer': {
      const user = await requireUser(client, accessToken);
      const { error } = await client.from('player_seasons').delete().eq('id', args.id).eq('creator_id', user.id);
      if (error) throw error;
      return null;
    }
    case 'search': {
      const q = `%${args.query}%`;
      const numericYear = Number.parseInt(args.query, 10) || 0;
      const [players, teams, leagues] = await Promise.all([
        rows(client.from('players').select('*').ilike('name', q)),
        rows(client.from('teams').select('*').ilike('name', q)),
        rows(client.from('league_seasons').select('*').or(`league_id.ilike.${q},year.eq.${numericYear}`)),
      ]);
      return { players, teams, yearlyLeagues: leagues.map((row) => ({
        id: row.id, leagueId: row.league_id, year: row.year,
        stats: transformBatterStats(row)?.stats, creatorId: row.creator_id || '',
      })) };
    }
    case 'getYearlyPlayerData': {
      const players = await rows(client.from('players').select('*').eq('id', args.playerId).limit(1));
      if (!players[0]) return null;
      const seasons = await rows(client.from('player_seasons').select('*').eq('player_id', args.playerId).eq('year', args.year).limit(1));
      if (!seasons[0]) return null;
      const leagues = await rows(client.from('league_seasons').select('*').eq('year', args.year).eq('league_id', 'league-kbo').limit(1));
      return {
        player: players[0], playerStats: mapPlayerSeason(seasons[0], players[0].name),
        leagueStats: leagues[0] ? {
          id: leagues[0].id, leagueId: leagues[0].league_id, year: leagues[0].year,
          stats: transformBatterStats(leagues[0])?.stats, runnerStats: undefined, creatorId: leagues[0].creator_id || '',
        } : null,
      };
    }
    case 'getPlayersWithYearlyStats': {
      const seasons = await rows(client.from('player_seasons').select('*').eq('year', args.year));
      return related(client, seasons);
    }
    case 'getPlayersByLeague': {
      const seasons = await allRows((from, to) => client.from('player_seasons').select('*')
        .eq('league_season_id', args.yearlyLeagueId).order('id').range(from, to));
      return related(client, seasons);
    }
    case 'getAllYearlyPlayersWithNames': {
      const seasons = await allRows((from, to) => client.from('player_seasons').select('*')
        .order('year', { ascending: false }).order('id').range(from, to));
      return related(client, seasons);
    }
    case 'getRecentYearlyPlayersWithNames': {
      const seasons = await rows(client.from('player_seasons').select('*').order('year', { ascending: false }).order('id', { ascending: false }).limit(args.limit ?? 5));
      return related(client, seasons);
    }
    case 'getMyYearlyPlayersWithNames': {
      const user = await requireUser(client, accessToken);
      const seasons = await rows(client.from('player_seasons').select('*').eq('creator_id', user.id)
        .order('year', { ascending: false }).order('id', { ascending: false }).limit(args.limit ?? 5));
      return related(client, seasons);
    }
    case 'getTeamWithPlayers': {
      const teams = await rows(client.from('team_seasons').select('*').eq('team_id', args.teamId).eq('year', args.year).limit(1));
      const teamSeason = teams[0];
      if (!teamSeason) return { team: null, players: [] };
      const joins = await rows(client.from('player_team_seasons').select('player_season_id').eq('team_season_id', teamSeason.id));
      const seasons = await byIds(client, 'player_seasons', 'id', joins.map((row) => row.player_season_id), '*');
      const players = await related(client, seasons);
      return {
        team: { id: teamSeason.id, teamId: teamSeason.team_id, yearlyLeagueId: teamSeason.league_season_id,
          year: teamSeason.year, runnerStats: undefined, creatorId: teamSeason.creator_id || '',
          defaultLineupId: teamSeason.default_lineup_id || null },
        players: players.map((player) => ({ ...player, yearlyTeamIds: [teamSeason.id] })),
      };
    }
    case 'getPlayers': {
      const players = await rows(client.from('players').select('*'));
      return players.map(({ id, name, position, bats, throws }) => ({ id, name, position, bats, throws }));
    }
    case 'addPlayer': {
      await requireUser(client, accessToken);
      const { error } = await client.from('players').insert([args.player]);
      if (error) throw error;
      return null;
    }
    case 'getYearlyPlayers':
      return handlePlayerOperation(client, 'getPlayersWithYearlyStats', args, accessToken);
    default: {
      const failure = new Error('지원하지 않는 선수 데이터 작업입니다.');
      failure.status = 404;
      throw failure;
    }
  }
}
