-- 리그가 없는 팀(사회인 야구 등)을 저장할 수 있게 한다. 리그는 나중에 연결할 수 있다.
alter table public.team_seasons
  alter column league_season_id drop not null;

-- 선수 파일 한 개를 한 번에 저장한다. 하나라도 실패하면 아무것도 저장하지 않는다.
-- 팀 id나 이름이 있으면 팀과 라인업까지, 없으면 선수 기록만 저장한다.
-- 호출한 사용자의 권한으로 실행되므로 읽기·쓰기 정책이 그대로 적용된다.
create function public.save_player_sheet(payload jsonb)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  team public.team_seasons;
  new_team_id text;
  lineup text := payload ->> 'lineup_id';
  item record;
  current_season record;
  season_id text;
  target_player_id text;
  bad_rows text;
  slot_players jsonb := '{}';
  saved_ids text[] := '{}';
begin
  if uid is null then
    raise exception '로그인이 필요합니다.';
  end if;

  if payload ->> 'team_id' is null and payload ->> 'name' is null then
    team := null;
  elsif payload ->> 'team_id' is null then
    new_team_id := 'team-' || gen_random_uuid();
    insert into public.teams (id, code, name) values (new_team_id, new_team_id, payload ->> 'name');
    insert into public.team_seasons (id, team_id, league_season_id, year, creator_id)
    values (new_team_id || '-' || (payload ->> 'year'), new_team_id, payload ->> 'league_id', (payload ->> 'year')::integer, uid)
    returning * into team;
  else
    select * into team from public.team_seasons t where t.id = payload ->> 'team_id' and t.creator_id = uid;
    if not found then
      raise exception '내가 만든 팀만 수정할 수 있습니다.';
    end if;
  end if;

  select string_agg(x.row_number || '행', ', ' order by x.row_number) into bad_rows
  from jsonb_to_recordset(payload -> 'players') as x(row_number integer, id text)
  where x.id is not null
    and not exists (select 1 from public.player_seasons s where s.id = x.id and s.creator_id = uid);
  if bad_rows is not null then
    raise exception '%: 선수 id가 없거나 내가 만든 선수가 아닙니다.', bad_rows;
  end if;

  for item in
    select * from jsonb_to_recordset(payload -> 'players') as x(
      id text, name text, slot integer, year integer, "1B" integer, "2B" integer, "3B" integer, hr integer, bb integer, hbp integer,
      so integer, go integer, fo integer, sf integer, sh integer, r integer, rbi integer
    )
  loop
    item.year := coalesce(team.year, item.year);
    if item.id is null then
      target_player_id := 'player-' || gen_random_uuid();
      season_id := target_player_id || '-' || item.year;
      insert into public.players (id, name) values (target_player_id, item.name);
      insert into public.player_seasons (
        id, player_id, league_season_id, year, creator_id, security_level,
        "1B", "2B", "3B", hr, bb, hbp, so, go, fo, sf, sh, r, rbi
      ) values (
        season_id, target_player_id, team.league_season_id, item.year, uid, coalesce(team.security_level, 0),
        item."1B", item."2B", item."3B", item.hr, item.bb, item.hbp, item.so, item.go, item.fo, item.sf, item.sh,
        coalesce(item.r, 0), coalesce(item.rbi, 0)
      );
    else
      season_id := item.id;
      select s.player_id, p.name, p.creator_id into current_season
      from public.player_seasons s join public.players p on p.id = s.player_id
      where s.id = season_id;
      target_player_id := current_season.player_id;
      if current_season.name <> item.name then
        -- 남이 등록한 선수의 사본은 원래 이름을 바꾸지 않고 새 선수로 나눈다.
        if current_season.creator_id = uid then
          update public.players set name = item.name where id = target_player_id;
        else
          target_player_id := 'player-' || gen_random_uuid();
          insert into public.players (id, name) values (target_player_id, item.name);
        end if;
      end if;
      update public.player_seasons s set
        player_id = target_player_id,
        -- 팀 파일에는 연도가 없으므로 선수의 연도를 그대로 둔다.
        year = case when team.id is null then coalesce(item.year, s.year) else s.year end,
        "1B" = item."1B", "2B" = item."2B", "3B" = item."3B", hr = item.hr, bb = item.bb, hbp = item.hbp,
        so = item.so, go = item.go, fo = item.fo, sf = item.sf, sh = item.sh,
        r = coalesce(item.r, s.r), rbi = coalesce(item.rbi, s.rbi)
      where s.id = season_id;
    end if;

    saved_ids := saved_ids || season_id;
    if item.slot is not null then
      slot_players := slot_players || jsonb_build_object(item.slot::text, season_id);
    end if;
  end loop;

  if team.id is null then
    return '{}';
  end if;

  insert into public.player_team_seasons (id, player_season_id, team_season_id)
  select 'roster-' || team.id || '-' || x.id, x.id, team.id
  from (
    select unnest(saved_ids) as id
    union
    select jsonb_array_elements_text(coalesce(payload -> 'roster_ids', '[]'))
  ) x
  on conflict (player_season_id, team_season_id) do nothing;

  -- 타순이 있을 때만 라인업을 바꾼다. 파일에 없는 선수의 타순은 그대로 둔다.
  if slot_players = '{}' then
    lineup := null;
  else
    if lineup is null then
      lineup := 'lineup-' || gen_random_uuid();
      insert into public.lineups (id, team_season_id, name, year, creator_id, is_default, security_level)
      values (lineup, team.id, payload ->> 'lineup_name', team.year, uid, false, team.security_level);
      update public.team_seasons set default_lineup_id = lineup where id = team.id and default_lineup_id is null;
    elsif not exists (
      select 1 from public.lineups l where l.id = lineup and l.creator_id = uid and l.team_season_id = team.id
    ) then
      raise exception '내가 만든 라인업만 수정할 수 있습니다.';
    end if;
    delete from public.lineup_slots s
    where s.lineup_id = lineup and (slot_players ? s.slot_number::text or s.player_season_id = any (saved_ids));
    insert into public.lineup_slots (id, lineup_id, slot_number, player_season_id)
    select lineup || '-slot-' || e.key, lineup, e.key::integer, e.value from jsonb_each_text(slot_players) e;
  end if;

  return jsonb_build_object('team_id', team.id, 'lineup_id', lineup);
exception
  when unique_violation then
    raise exception '같은 선수와 연도의 기록이 이미 있어 저장할 수 없습니다.';
end
$$;

revoke execute on function public.save_player_sheet(jsonb) from public, anon;
grant execute on function public.save_player_sheet(jsonb) to authenticated;
