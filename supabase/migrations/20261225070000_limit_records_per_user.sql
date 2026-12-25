-- 한 사람이 등록할 수 있는 수를 제한한다. 수정은 제한하지 않고, 이미 넘은 기록도 지우지 않는다.
-- 등급 100인 운영자와 SQL로 직접 넣는 경우는 제한하지 않는다.
create function public.record_limit(kind text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case kind when 'league' then 2 when 'league_season' then 10 when 'team' then 5 when 'player' then 100 when 'lineup' then 10 end
$$;

create index player_seasons_creator_idx on public.player_seasons (creator_id);

create function public.check_record_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null or public.user_security_level() >= 100 then
    return new;
  end if;
  -- 동시에 저장해 한도를 넘지 않도록 사용자별로 차례대로 확인한다.
  perform pg_advisory_xact_lock(hashtextextended('record_limit:' || uid, 0));

  if tg_table_name in ('leagues', 'league_seasons') then
    if (
      select count(*) from (
        select l.id from public.leagues l where l.creator_id = uid
        union select s.league_id from public.league_seasons s where s.creator_id = uid
        union select case when tg_table_name = 'leagues' then to_jsonb(new) ->> 'id' else to_jsonb(new) ->> 'league_id' end
      ) x
    ) > public.record_limit('league') then
      raise exception '리그는 %개까지 등록할 수 있습니다. 쓰지 않는 리그를 지워주세요.', public.record_limit('league');
    end if;
  end if;

  if tg_table_name = 'league_seasons' then
    if (
      select count(*) from public.league_seasons s
      where s.creator_id = uid and s.league_id = to_jsonb(new) ->> 'league_id'
    ) >= public.record_limit('league_season') then
      raise exception '한 리그에는 시즌을 %개까지 등록할 수 있습니다.', public.record_limit('league_season');
    end if;
  elsif tg_table_name in ('teams', 'team_seasons') then
    if (select count(*) from public.team_seasons t where t.creator_id = uid) >= public.record_limit('team')
      or (tg_table_name = 'teams' and (select count(*) from public.teams t where t.creator_id = uid) >= 2 * public.record_limit('team')) then
      raise exception '팀은 %개까지 등록할 수 있습니다. 쓰지 않는 팀을 지워주세요.', public.record_limit('team');
    end if;
  elsif tg_table_name in ('players', 'player_seasons') then
    -- 이름만 바꾸는 저장(upsert)도 여기를 지나므로, 이미 있는 선수는 확인하지 않는다.
    if tg_table_name = 'players' and exists (select 1 from public.players p where p.id = to_jsonb(new) ->> 'id') then
      return new;
    end if;
    if (select count(*) from public.player_seasons s where s.creator_id = uid) >= public.record_limit('player')
      or (tg_table_name = 'players' and (select count(*) from public.players p where p.creator_id = uid) >= 2 * public.record_limit('player')) then
      raise exception '선수는 %명까지 등록할 수 있습니다. 쓰지 않는 선수를 지워주세요.', public.record_limit('player');
    end if;
  elsif tg_table_name = 'lineups' then
    if (select count(*) from public.lineups l where l.creator_id = uid) >= public.record_limit('lineup') then
      raise exception '라인업은 %개까지 등록할 수 있습니다. 쓰지 않는 라인업을 지워주세요.', public.record_limit('lineup');
    end if;
  end if;
  return new;
end
$$;

create trigger limit_leagues before insert on public.leagues for each row execute function public.check_record_limit();
create trigger limit_league_seasons before insert on public.league_seasons for each row execute function public.check_record_limit();
create trigger limit_teams before insert on public.teams for each row execute function public.check_record_limit();
create trigger limit_team_seasons before insert on public.team_seasons for each row execute function public.check_record_limit();
create trigger limit_players before insert on public.players for each row execute function public.check_record_limit();
create trigger limit_player_seasons before insert on public.player_seasons for each row execute function public.check_record_limit();
create trigger limit_lineups before insert on public.lineups for each row execute function public.check_record_limit();

-- 내가 등록한 수와 한도. 제한이 없는 계정은 한도가 비어 있다.
create function public.my_record_usage()
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_object_agg(x.kind, jsonb_build_object(
    'used', x.used,
    'limit', case when public.user_security_level() < 100 then public.record_limit(x.kind) end
  ))
  from (
    select 'league' as kind, (
      select count(*) from (
        select l.id from public.leagues l where l.creator_id = auth.uid()
        union select s.league_id from public.league_seasons s where s.creator_id = auth.uid()
      ) ids
    ) as used
    union all select 'team', (select count(*) from public.team_seasons t where t.creator_id = auth.uid())
    union all select 'player', (select count(*) from public.player_seasons s where s.creator_id = auth.uid())
    union all select 'lineup', (select count(*) from public.lineups l where l.creator_id = auth.uid())
  ) x
$$;

create function public.delete_my_lineups(target_ids text[])
returns void
language plpgsql
set search_path = ''
as $$
begin
  if exists (
    select 1 from unnest(target_ids) as x(id)
    where not exists (select 1 from public.lineups l where l.id = x.id and l.creator_id = auth.uid())
  ) then
    raise exception '내가 만든 라인업만 지울 수 있습니다.';
  end if;
  delete from public.lineups l where l.id = any (target_ids);
end
$$;

-- 연결된 내 팀과 선수는 연동만 풀고, 남의 것이 연결되어 있으면 지우지 못하게 막는다.
-- 남의 비공개 기록까지 확인해야 하므로 소유자 권한으로 실행한다. 본인 기록인지는 직접 확인한다.
create function public.delete_my_leagues(target_ids text[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  used_names text;
  league_ids text[];
begin
  if uid is null or exists (
    select 1 from unnest(target_ids) as x(id)
    where not exists (select 1 from public.league_seasons s where s.id = x.id and s.creator_id = uid)
  ) then
    raise exception '내가 만든 리그만 지울 수 있습니다.';
  end if;
  select string_agg(l.name || ' ' || s.year, ', ') into used_names
  from public.league_seasons s join public.leagues l on l.id = s.league_id
  where s.id = any (target_ids) and (
    exists (select 1 from public.team_seasons t where t.league_season_id = s.id and t.creator_id is distinct from uid)
    or exists (select 1 from public.player_seasons p where p.league_season_id = s.id and p.creator_id is distinct from uid)
  );
  if used_names is not null then
    raise exception '다른 사용자의 팀이나 선수가 연결되어 있어 지울 수 없습니다: %', used_names;
  end if;
  update public.team_seasons t set league_season_id = null where t.league_season_id = any (target_ids);
  update public.player_seasons p set league_season_id = null where p.league_season_id = any (target_ids);
  select array_agg(distinct s.league_id) into league_ids from public.league_seasons s where s.id = any (target_ids);
  delete from public.league_seasons s where s.id = any (target_ids);
  delete from public.leagues l
  where l.id = any (league_ids) and l.creator_id = uid
    and not exists (select 1 from public.league_seasons s where s.league_id = l.id);
end
$$;

revoke execute on function public.check_record_limit(), public.my_record_usage(), public.delete_my_lineups(text[]),
  public.delete_my_leagues(text[]) from public, anon;
grant execute on function public.my_record_usage(), public.delete_my_lineups(text[]), public.delete_my_leagues(text[]) to authenticated;
