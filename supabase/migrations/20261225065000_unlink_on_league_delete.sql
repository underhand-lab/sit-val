-- 리그 시즌을 지워도 연결된 팀과 선수 기록은 남기고 연동만 푼다. 이전에는 다른 사용자의 기록까지 함께 지워졌다.
alter table public.team_seasons
  drop constraint team_seasons_league_season_id_fkey,
  add constraint team_seasons_league_season_id_fkey
    foreign key (league_season_id) references public.league_seasons(id) on delete set null;

alter table public.player_seasons
  drop constraint player_seasons_league_season_id_fkey,
  add constraint player_seasons_league_season_id_fkey
    foreign key (league_season_id) references public.league_seasons(id) on delete set null;
