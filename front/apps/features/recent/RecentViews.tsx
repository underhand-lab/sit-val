import { useMemo } from 'react';
import { readRecentViews } from '../../services/recentViews';
import { useUserId } from '../../services/useUserId';
import { useLoad } from '../hierarchy/useLoad';
import { SearchResultRow } from '../search/SearchResultRow';
import { loadRecentViews } from './loadRecentViews';

const stayOpen = () => {};

export function RecentViews() {
  const userId = useUserId();
  const key = useMemo(() => {
    const views = userId ? readRecentViews(userId) : [];
    return views.length ? JSON.stringify(views) : undefined;
  }, [userId]);
  const { data: items } = useLoad(key, loadRecentViews, { keep: true });
  if (!items?.length) return null;

  return (
    <section className="recent-views" aria-label="최근 본 자료" style={{ maxWidth: '440px', margin: '0 auto 24px', textAlign: 'left' }}>
      <div className="analysis-search-label">최근 본 자료</div>
      {items.map((item) => <SearchResultRow key={item.to} item={item} onNavigate={stayOpen} showKind />)}
    </section>
  );
}
