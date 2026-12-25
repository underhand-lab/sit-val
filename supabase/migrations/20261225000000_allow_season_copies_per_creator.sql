-- creator_id가 비어 있는 기본 기록도 리그·연도, 선수·연도마다 하나만 유지한다.
alter table public.league_seasons
  drop constraint league_seasons_league_id_year_key,
  add constraint league_seasons_league_id_year_creator_id_key
    unique nulls not distinct (league_id, year, creator_id);

alter table public.player_seasons
  drop constraint player_seasons_player_id_year_key,
  add constraint player_seasons_player_id_year_creator_id_key
    unique nulls not distinct (player_id, year, creator_id);
