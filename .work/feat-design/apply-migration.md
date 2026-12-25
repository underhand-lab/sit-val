# Current Task

## Goal

* 사용자별 중복 제한 마이그레이션을 실제 DB에 적용한다.

## Plan

* [x] CLI와 연결 상태 확인
* [x] 적용할 SQL 정리와 임시 Postgres 검증
* [x] CLI 로그인
* [x] 사전 확인과 적용
* [x] 적용 결과 확인

## 마이그레이션별 상태

| 파일 | 내용 | 실제 DB |
|---|---|---|
| `01-create-table.sql` | 테이블 | 적용됨. 다시 실행하지 않는다. |
| `02-row-level-security.sql` | 접근 권한 | 적용됨. 정책과 권한을 확인했다. |
| `03-seed-data.sql` | 2024년 기본 데이터 | 적용됨. 다시 실행하지 않는다. |
| `20261208010725_add_player_season_runner_stats.sql` | 선수 주루 능력 컬럼 | 적용됨(이력 있음). 다시 실행하지 않는다. |
| `20261225000000_allow_season_copies_per_creator.sql` | 사용자별 중복 제한 | 적용됨(2026-12-25, 이력 있음) |

## SQL

### 1. 사전 확인 (읽기 전용)

버전은 150000 이상, 제약 이름은 `league_seasons_league_id_year_key`와 `player_seasons_player_id_year_key`여야 한다. RLS는 Sit-Val의 9개 테이블 모두 true여야 한다.

```sql
select current_setting('server_version_num')::int as version;

select conrelid::regclass as table_name, conname, pg_get_constraintdef(oid) as definition
from pg_constraint
where contype = 'u'
  and conrelid in ('public.league_seasons'::regclass, 'public.player_seasons'::regclass);

select relname, relrowsecurity,
  (select count(*) from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname) as policies
from pg_class c
where relnamespace = 'public'::regnamespace and relkind = 'r'
order by relname;

select to_regclass('supabase_migrations.schema_migrations') as migration_history;
```

### 2. 적용

```sql
begin;

alter table public.league_seasons
  drop constraint league_seasons_league_id_year_key,
  add constraint league_seasons_league_id_year_creator_id_key
    unique nulls not distinct (league_id, year, creator_id);

alter table public.player_seasons
  drop constraint player_seasons_player_id_year_key,
  add constraint player_seasons_player_id_year_creator_id_key
    unique nulls not distinct (player_id, year, creator_id);

commit;
```

### 3. 적용 확인

1번의 두 번째 조회를 다시 실행한다. 두 제약 모두 `UNIQUE NULLS NOT DISTINCT (..., year, creator_id)`여야 한다.

### 4. 되돌리기 (문제가 있을 때만)

같은 리그·연도나 선수·연도의 사본이 이미 생겼다면 실패하고 아무것도 바뀌지 않는다.

```sql
begin;

alter table public.league_seasons
  drop constraint league_seasons_league_id_year_creator_id_key,
  add constraint league_seasons_league_id_year_key unique (league_id, year);

alter table public.player_seasons
  drop constraint player_seasons_player_id_year_creator_id_key,
  add constraint player_seasons_player_id_year_key unique (player_id, year);

commit;
```

## Progress

* PostgreSQL 17의 `underhand-lab`(`buwnnhtragbdbvwiiaig`)에 CLI 3.5.0 `db push`로 적용했다.
* 적용 후 제약과 이력을 확인했다. 기존 데이터 건수는 리그 1, 선수 9, 라인업 1로 변하지 않았다.

## Decisions

* `01`~`03` 파일은 CLI의 `<버전>_<이름>.sql` 형식이 아니어서 `db push` 대상인지 `--dry-run`으로 먼저 확인한다.
* 원격 이력에 `20261208010725`가 없으면 `db push`가 이미 있는 컬럼을 다시 추가하려다 실패한다. 이 경우 이력만 `applied`로 맞춘 뒤 적용한다. 실제로는 이력이 있어 필요하지 않았다.

## Pending

* 앱과 선수 API 서버 배포.
* 실제 계정으로 저장 확인.

## Issues (범위 밖, 미수정)

* 로그인한 사용자는 누구나 `leagues`, `teams`, `players`, `player_team_seasons`, `lineup_slots`를 수정·삭제할 수 있다. `leagues`나 `players` 행을 지우면 연결된 시즌 기록도 함께 삭제된다.
* 같은 DB를 `gamebook_*` 앱도 사용한다. 두 저장소가 마이그레이션 이력을 공유하므로 `db push` 전에 `--dry-run`으로 대상을 확인한다.

## Change Log

* 2026-12-25: SQL 정리 및 검증. 실제 DB에는 미적용.
* 2026-12-25: 실제 DB에 적용 및 확인.
