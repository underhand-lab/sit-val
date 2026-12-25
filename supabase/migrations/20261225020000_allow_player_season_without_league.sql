-- 리그가 없는 선수 기록(사회인 야구 등)을 저장할 수 있게 한다. 리그는 나중에 연결할 수 있다.
alter table public.player_seasons
  alter column league_season_id drop not null;
