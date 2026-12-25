const PLACEHOLDER_PREFIX = 'placeholder-';

export const createPlaceholderPlayerId = (pageId: string | undefined, slot: number) =>
  `${PLACEHOLDER_PREFIX}${pageId}-${slot}`;

export const isLineupPlayerId = (playerId: string) =>
  Boolean(playerId) && !playerId.startsWith(PLACEHOLDER_PREFIX);
