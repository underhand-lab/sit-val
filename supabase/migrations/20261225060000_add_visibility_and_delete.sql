-- 사용자가 자기 기록의 공개 범위를 바꾸고 지울 수 있게 한다.
-- 앱의 비공개는 등급 90이다. 등급 100(공용 KBO 기록과 그 사본)은 여기서 바꾸지 않는다.

-- 비공개 팀의 이름이 보이지 않게 한다. 등록자가 없는 공용 팀의 이름은 계속 공개한다.
alter policy "public read teams" on public.teams
using (
  creator_id is null
  or creator_id = (select auth.uid())
  or exists (select 1 from public.team_seasons s where s.team_id = teams.id)
);

-- 새 팀과 선수의 등급을 받도록 바꾼다. 그 밖의 동작은 이전과 같다.
create or replace function public.save_player_sheet(payload jsonb)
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
  -- 새 팀이나 팀 없는 선수의 등급. 이미 있는 팀에 넣으면 팀의 등급을 따른다.
  new_level smallint := coalesce((payload ->> 'security_level')::smallint, 0);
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
    insert into public.team_seasons (id, team_id, league_season_id, year, creator_id, security_level)
    values (new_team_id || '-' || (payload ->> 'year'), new_team_id, payload ->> 'league_id', (payload ->> 'year')::integer, uid, new_level)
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
        season_id, target_player_id, team.league_season_id, item.year, uid, coalesce(team.security_level, new_level),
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

-- 팀의 등급을 바꾸고, 팀에 넣은 내 선수와 내 라인업에도 적용한다.
-- 낮출 때는 팀과 같은 등급이던 것만 낮춰, 따로 더 높인 기록은 그대로 둔다.
create function public.set_team_level(target_id text, new_level smallint)
returns void
language plpgsql
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  old_level smallint;
begin
  if new_level not between 0 and 99 then
    raise exception '공개 범위가 올바르지 않습니다.';
  end if;
  select t.security_level into old_level from public.team_seasons t where t.id = target_id and t.creator_id = uid;
  if not found then
    raise exception '내가 만든 팀만 수정할 수 있습니다.';
  end if;
  update public.team_seasons t set security_level = new_level where t.id = target_id and t.security_level < 100;
  update public.lineups l set security_level = new_level
  where l.team_season_id = target_id and l.creator_id = uid and l.security_level < 100
    and (l.security_level = old_level or l.security_level < new_level);
  update public.player_seasons s set security_level = new_level
  where s.creator_id = uid and s.security_level < 100
    and (s.security_level = old_level or s.security_level < new_level)
    and exists (select 1 from public.player_team_seasons l where l.player_season_id = s.id and l.team_season_id = target_id);
end
$$;

-- 바꾼 선수 수를 돌려준다. 등급 100은 세지 않는다.
create function public.set_player_level(target_ids text[], new_level smallint)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  changed integer;
begin
  if new_level not between 0 and 99 then
    raise exception '공개 범위가 올바르지 않습니다.';
  end if;
  update public.player_seasons s set security_level = new_level
  where s.id = any (target_ids) and s.creator_id = auth.uid() and s.security_level < 100;
  get diagnostics changed = row_count;
  return changed;
end
$$;

-- 남의 비공개 라인업까지 확인하고 이름도 지워야 하므로 소유자 권한으로 실행한다. 본인 기록인지는 직접 확인한다.
create function public.delete_my_players(target_ids text[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  used_names text;
  player_ids text[];
begin
  if uid is null or exists (
    select 1 from unnest(target_ids) as x(id)
    where not exists (select 1 from public.player_seasons s where s.id = x.id and s.creator_id = uid)
  ) then
    raise exception '내가 만든 선수만 지울 수 있습니다.';
  end if;
  select string_agg(distinct p.name, ', ') into used_names
  from public.lineup_slots ls
  join public.lineups l on l.id = ls.lineup_id
  join public.player_seasons s on s.id = ls.player_season_id
  join public.players p on p.id = s.player_id
  where s.id = any (target_ids) and l.creator_id is distinct from uid;
  if used_names is not null then
    raise exception '다른 사용자의 라인업에 들어 있어 지울 수 없습니다: %', used_names;
  end if;
  select array_agg(distinct s.player_id) into player_ids from public.player_seasons s where s.id = any (target_ids);
  delete from public.player_seasons s where s.id = any (target_ids);
  delete from public.players p
  where p.id = any (player_ids) and p.creator_id = uid
    and not exists (select 1 from public.player_seasons s where s.player_id = p.id);
end
$$;

-- 팀과 그 팀의 내 라인업을 지운다. 선수는 남긴다.
create function public.delete_my_teams(target_ids text[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  used_names text;
  team_ids text[];
begin
  if uid is null or exists (
    select 1 from unnest(target_ids) as x(id)
    where not exists (select 1 from public.team_seasons t where t.id = x.id and t.creator_id = uid)
  ) then
    raise exception '내가 만든 팀만 지울 수 있습니다.';
  end if;
  select string_agg(distinct n.name, ', ') into used_names
  from public.lineups l
  join public.team_seasons t on t.id = l.team_season_id
  join public.teams n on n.id = t.team_id
  where t.id = any (target_ids) and l.creator_id is distinct from uid;
  if used_names is not null then
    raise exception '다른 사용자가 만든 라인업이 있어 지울 수 없습니다: %', used_names;
  end if;
  select array_agg(distinct t.team_id) into team_ids from public.team_seasons t where t.id = any (target_ids);
  delete from public.team_seasons t where t.id = any (target_ids);
  delete from public.teams n
  where n.id = any (team_ids) and n.creator_id = uid
    and not exists (select 1 from public.team_seasons t where t.team_id = n.id);
end
$$;

revoke execute on function public.set_team_level(text, smallint), public.set_player_level(text[], smallint),
  public.delete_my_players(text[]), public.delete_my_teams(text[]) from public, anon;
grant execute on function public.set_team_level(text, smallint), public.set_player_level(text[], smallint),
  public.delete_my_players(text[]), public.delete_my_teams(text[]) to authenticated;
