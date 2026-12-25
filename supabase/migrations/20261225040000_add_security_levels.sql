-- 기록과 사용자에 보안 등급을 둔다. 사용자 등급이 기록 등급 이상이면 읽을 수 있고, 아니면 작성자만 읽는다.
-- 0은 누구나 읽는 공개 등급이다. 비로그인 사용자와 등급을 지정하지 않은 사용자는 0이다.
alter table public.league_seasons
  add column security_level smallint not null default 0 check (security_level between 0 and 100);
alter table public.team_seasons
  add column security_level smallint not null default 0 check (security_level between 0 and 100);
alter table public.player_seasons
  add column security_level smallint not null default 0 check (security_level between 0 and 100);
alter table public.lineups
  add column security_level smallint not null default 0 check (security_level between 0 and 100);

-- 운영자가 넣은 KBO 기록은 가장 높은 등급으로 둔다.
update public.league_seasons set security_level = 100
where creator_id is null and league_id = 'league-kbo';
update public.team_seasons t set security_level = 100
from public.league_seasons l
where l.id = t.league_season_id and t.creator_id is null and l.creator_id is null and l.league_id = 'league-kbo';
update public.player_seasons p set security_level = 100
from public.league_seasons l
where l.id = p.league_season_id and p.creator_id is null and l.creator_id is null and l.league_id = 'league-kbo';

-- 사용자 등급은 auth.users.raw_app_meta_data의 sit_val_security_level에 숫자로 둔다. 사용자가 스스로 바꿀 수 없는 값이다.
create function public.user_security_level()
returns numeric
language sql
stable
set search_path = ''
as $$
  select case
    when jsonb_typeof(auth.jwt() -> 'app_metadata' -> 'sit_val_security_level') = 'number'
      then (auth.jwt() -> 'app_metadata' ->> 'sit_val_security_level')::numeric
    else 0
  end
$$;

alter policy "public read league seasons" on public.league_seasons
using (security_level <= (select public.user_security_level()) or creator_id = (select auth.uid()));
alter policy "public read team seasons" on public.team_seasons
using (security_level <= (select public.user_security_level()) or creator_id = (select auth.uid()));
alter policy "public read player seasons" on public.player_seasons
using (security_level <= (select public.user_security_level()) or creator_id = (select auth.uid()));
alter policy "public read lineups" on public.lineups
using (security_level <= (select public.user_security_level()) or creator_id = (select auth.uid()));

-- 아래 조회에도 위 정책이 적용되므로, 연결된 기록을 읽을 수 있을 때만 보인다.
alter policy "public read player team seasons" on public.player_team_seasons
using (
  exists (select 1 from public.player_seasons s where s.id = player_season_id)
  and exists (select 1 from public.team_seasons t where t.id = team_season_id)
);
alter policy "public read lineup slots" on public.lineup_slots
using (exists (select 1 from public.lineups l where l.id = lineup_id));

-- 선수 이름은 등록한 사람이거나 읽을 수 있는 시즌 기록이 있을 때만 보인다.
alter policy "public read players" on public.players
using (
  creator_id = (select auth.uid())
  or exists (select 1 from public.player_seasons s where s.player_id = players.id)
);

-- 등급이 높은 남의 시즌은 조회되지 않으므로, 삭제 조건은 권한과 관계없이 시즌이 있는지 확인한다.
create function public.league_has_seasons(target_id text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$ select exists (select 1 from public.league_seasons s where s.league_id = target_id) $$;

create function public.team_has_seasons(target_id text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$ select exists (select 1 from public.team_seasons s where s.team_id = target_id) $$;

alter policy "owner delete unused leagues" on public.leagues
using ((select auth.uid()) = creator_id and not public.league_has_seasons(id));
alter policy "owner delete unused teams" on public.teams
using ((select auth.uid()) = creator_id and not public.team_has_seasons(id));
