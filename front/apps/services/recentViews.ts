export const VIEW_PATHS = ['/league', '/team', '/player', '/lineup'] as const;

export interface RecentView {
  path: typeof VIEW_PATHS[number];
  id: string;
}

const LIMIT = 8;
const keyOf = (userId: string) => `sit-val:recent-views:${userId}`;

/** 최근에 본 것부터 돌려준다. */
export function readRecentViews(userId: string): RecentView[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(keyOf(userId)) ?? '[]');
    return Array.isArray(saved) ? saved.filter((view) => VIEW_PATHS.includes(view?.path) && typeof view.id === 'string') : [];
  } catch {
    return [];
  }
}

export function recordRecentView(userId: string, { path, id }: RecentView) {
  try {
    const others = readRecentViews(userId).filter((view) => view.path !== path || view.id !== id);
    localStorage.setItem(keyOf(userId), JSON.stringify([{ path, id }, ...others].slice(0, LIMIT)));
  } catch {
    // 브라우저에 저장할 수 없어도 화면은 그대로 쓸 수 있다.
  }
}
