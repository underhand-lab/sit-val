alter table public.player_seasons
  add column runner_stats jsonb,
  add constraint player_seasons_runner_stats_valid check (
    case
      when runner_stats is null then true
      when jsonb_typeof(runner_stats) <> 'object' then false
      else runner_stats - array[
        's_r1_r2_safe', 's_r1_r2_out', 's_r2_r3_safe', 's_r2_r3_out',
        '1B_r2_home_safe', '1B_r2_home_out', '1B_r2_r3_safe',
        '1B_r1_r3_safe', '1B_r1_r3_out', '1B_r1_r2_safe',
        '2B_r1_home_safe', '2B_r1_home_out', '2B_r1_r3_safe',
        'fo_r3_home_safe', 'fo_r3_home_out', 'fo_r3_r3_safe',
        'go_r1_r2_out', 'go_b_r1_out'
      ] = '{}'::jsonb
      and not jsonb_path_exists(
        runner_stats, 'strict $.* ? (@.type() != "number" || @ < 0 || @ > 1)'
      )
    end
  );

comment on column public.player_seasons.runner_stats is
  'Optional player-season baserunning probabilities. Missing fields use the analysis baseline.';
