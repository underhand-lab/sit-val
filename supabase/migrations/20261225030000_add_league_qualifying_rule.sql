-- 규정 타석은 리그와 시대마다 다르므로 리그 시즌에 경기 수와 경기당 타석을 둔다. 비어 있으면 규정 타석이 없다.
alter table public.league_seasons
  add column if not exists games integer check (games > 0),
  add column if not exists qualified_pa_per_game double precision check (qualified_pa_per_game > 0);

comment on column public.league_seasons.games is
  'Scheduled games per team in the season.';
comment on column public.league_seasons.qualified_pa_per_game is
  'Plate appearances per game needed to qualify. Qualified PA = floor(games * qualified_pa_per_game).';

-- 공용 KBO 기록은 화면에서 고칠 수 없어 여기서 채운다. KBO는 2015년부터 144경기다.
update public.league_seasons
set games = 144, qualified_pa_per_game = 3.1
where league_id = 'league-kbo' and creator_id is null and year between 2015 and 2026;
