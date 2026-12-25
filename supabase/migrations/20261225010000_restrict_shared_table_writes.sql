-- 앱에서 읽기만 하는 공용 정보는 관리자만 수정한다.
drop policy "authenticated write leagues" on public.leagues;
drop policy "authenticated write teams" on public.teams;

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

create policy "owner write player team seasons"
on public.player_team_seasons
for all
to authenticated
using (exists (
  select 1 from public.player_seasons s
  where s.id = player_season_id and s.creator_id = (select auth.uid())
))
with check (exists (
  select 1 from public.player_seasons s
  where s.id = player_season_id and s.creator_id = (select auth.uid())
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
