-- 리그는 로그인한 사용자가 등록하고, 등록한 사람만 수정한다.
-- 기존 리그는 연도 기록이 모두 한 사람 것이면 그 사람을 등록자로 채우고, 아니면 비워 두어 관리자만 수정한다.
alter table public.leagues add column creator_id uuid references auth.users(id);
update public.leagues l
set creator_id = s.creator_id
from (
  select league_id, (array_agg(creator_id))[1] as creator_id
  from public.league_seasons
  group by league_id
  having count(distinct creator_id) = 1 and count(creator_id) = count(*)
) s
where s.league_id = l.id;
alter table public.leagues alter column creator_id set default auth.uid();

drop policy "authenticated write leagues" on public.leagues;

create policy "owner insert leagues"
on public.leagues
for insert
to authenticated
with check ((select auth.uid()) = creator_id);

create policy "owner update leagues"
on public.leagues
for update
to authenticated
using ((select auth.uid()) = creator_id)
with check ((select auth.uid()) = creator_id);

-- 리그를 지우면 연결된 시즌 기록도 지워지므로, 시즌이 없는 리그만 지울 수 있다.
create policy "owner delete unused leagues"
on public.leagues
for delete
to authenticated
using (
  (select auth.uid()) = creator_id
  and not exists (select 1 from public.league_seasons s where s.league_id = leagues.id)
);

-- 팀은 로그인한 사용자가 추가하고, 추가한 사람만 수정한다.
-- 기존 팀도 리그와 같은 기준으로 등록자를 채운다.
alter table public.teams add column creator_id uuid references auth.users(id);
update public.teams t
set creator_id = s.creator_id
from (
  select team_id, (array_agg(creator_id))[1] as creator_id
  from public.team_seasons
  group by team_id
  having count(distinct creator_id) = 1 and count(creator_id) = count(*)
) s
where s.team_id = t.id;
alter table public.teams alter column creator_id set default auth.uid();

drop policy "authenticated write teams" on public.teams;

create policy "owner insert teams"
on public.teams
for insert
to authenticated
with check ((select auth.uid()) = creator_id);

create policy "owner update teams"
on public.teams
for update
to authenticated
using ((select auth.uid()) = creator_id)
with check ((select auth.uid()) = creator_id);

-- 팀을 지우면 연결된 시즌 기록도 지워지므로, 시즌이 없는 팀만 지울 수 있다.
create policy "owner delete unused teams"
on public.teams
for delete
to authenticated
using (
  (select auth.uid()) = creator_id
  and not exists (select 1 from public.team_seasons s where s.team_id = teams.id)
);

-- 기존 선수는 creator_id가 비어 있어 관리자만 수정할 수 있다.
-- 삭제는 다른 사용자의 시즌 기록까지 지우므로 작성자에게도 허용하지 않는다.
alter table public.players add column creator_id uuid references auth.users(id);
alter table public.players alter column creator_id set default auth.uid();

drop policy "authenticated write players" on public.players;

create policy "owner insert players"
on public.players
for insert
to authenticated
with check ((select auth.uid()) = creator_id);

create policy "owner update players"
on public.players
for update
to authenticated
using ((select auth.uid()) = creator_id)
with check ((select auth.uid()) = creator_id);

drop policy "authenticated write player team seasons" on public.player_team_seasons;

-- 선수를 만든 사람은 소속을, 팀을 만든 사람은 자기 팀의 선수 목록을 바꿀 수 있다.
create policy "owner write player team seasons"
on public.player_team_seasons
for all
to authenticated
using (exists (
  select 1 from public.player_seasons s
  where s.id = player_season_id and s.creator_id = (select auth.uid())
) or exists (
  select 1 from public.team_seasons t
  where t.id = team_season_id and t.creator_id = (select auth.uid())
))
with check (exists (
  select 1 from public.player_seasons s
  where s.id = player_season_id and s.creator_id = (select auth.uid())
) or exists (
  select 1 from public.team_seasons t
  where t.id = team_season_id and t.creator_id = (select auth.uid())
));

drop policy "authenticated write lineup slots" on public.lineup_slots;

create policy "owner write lineup slots"
on public.lineup_slots
for all
to authenticated
using (exists (
  select 1 from public.lineups l
  where l.id = lineup_id and l.creator_id = (select auth.uid())
))
with check (exists (
  select 1 from public.lineups l
  where l.id = lineup_id and l.creator_id = (select auth.uid())
));
