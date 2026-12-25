import { authRepository } from './db/authRepository';
import { cacheStore } from './db/cache';
import { leagueRepository } from './db/leagueRepository';
import { lineupRepository } from './db/lineupRepository';
import { playerRepository } from './db/playerRepository';
import { hierarchyRepository } from './db/hierarchyRepository';
import { teamRepository } from './db/teamRepository';
import { playerSheetRepository } from './db/playerSheetRepository';
import { referenceLeagueRepository } from './db/referenceLeague';
import { visibilityRepository } from './db/visibilityRepository';
import { usageRepository } from './db/usageRepository';
import { myItemsRepository } from './db/myItemsRepository';
import { leagueNameRepository } from './db/leagueNames';
import { configurePlayerDataProvider } from './db/playerDataProvider';
import { supabasePlayerDataProvider } from './db/supabasePlayerDataProvider';

configurePlayerDataProvider(supabasePlayerDataProvider);

export const db = {
  getSyncCache: cacheStore.get,

  ...authRepository,
  ...leagueRepository,
  ...leagueNameRepository,
  ...playerRepository,
  ...lineupRepository,
  ...hierarchyRepository,
  ...teamRepository,
  ...playerSheetRepository,
  ...referenceLeagueRepository,
  ...myItemsRepository,
  ...visibilityRepository,
  ...usageRepository,

  async seed() {
    console.log('Seed should be handled via Supabase Dashboard/SQL');
  }
};
