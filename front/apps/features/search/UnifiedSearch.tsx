import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { StatusMessage } from '../../common/components/StatusMessage';
import { buildSearchIndex, searchItems, suggestItems, type SearchItem } from './searchItems';
import { useSearchSources } from './useSearchSources';

const CREATE_OPTIONS = [
  { label: '새 리그', to: '/league' },
  { label: '새 팀', to: '/team' },
  { label: '새 선수', to: '/player' },
  { label: '새 라인업', to: '/lineup' },
];

interface Props {
  /** 결과를 골라 이동할 때 */
  onNavigate: () => void;
  onClose: () => void;
}

export function UnifiedSearch({ onNavigate, onClose }: Props) {
  const [searchTerm, setSearchTerm] = useState('');
  const query = useDeferredValue(searchTerm.trim());
  const resultsRef = useRef<HTMLDivElement>(null);
  const { sources, isLoading, failed } = useSearchSources();
  const index = useMemo(() => buildSearchIndex(sources), [sources]);
  const groups = useMemo(() => {
    if (query) return [{ label: '검색 결과', items: searchItems(index, query) }];
    const { recent, leagues } = suggestItems(index);
    return [{ label: '최근 편집', items: recent }, { label: '리그', items: leagues }];
  }, [index, query]);
  const visibleGroups = groups.filter(({ items }) => items.length > 0);

  useEffect(() => {
    if (resultsRef.current) resultsRef.current.scrollTop = 0;
  }, [query]);

  return (
    <>
      <div className="analysis-search-input">
        <input
          type="search"
          placeholder="리그, 팀, 선수, 라인업 검색"
          aria-label="리그, 팀, 선수, 라인업 검색"
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          autoFocus
        />
        <button type="button" onClick={onClose} aria-label="검색 닫기">✕</button>
      </div>
      <section className="analysis-search-panel" aria-label="검색 목록">
        <div className="analysis-search-results" ref={resultsRef}>
          {failed.length > 0 && <StatusMessage title={`${failed.join(', ')} 목록을 불러오지 못했습니다.`} tone="error" />}
          {visibleGroups.map(({ label, items }) => (
            <div key={label}>
              <div className="analysis-search-label">{label}</div>
              {items.map((item) => <ResultRow key={item.to} item={item} onNavigate={onNavigate} />)}
            </div>
          ))}
          {visibleGroups.length === 0 && (isLoading ? <StatusMessage title="목록을 불러오는 중..." />
            : failed.length === 0 && <StatusMessage title={query ? '검색 결과가 없습니다.' : '등록된 정보가 없습니다.'} />)}
        </div>
        <div className="analysis-search-row analysis-search-create">
          {CREATE_OPTIONS.map(({ label, to }) => <Link key={to} to={to} onClick={onNavigate}>{label}</Link>)}
        </div>
      </section>
    </>
  );
}

function ResultRow({ item, onNavigate }: { item: SearchItem; onNavigate: () => void }) {
  return (
    <Link to={item.to} onClick={onNavigate} className="analysis-search-row analysis-search-result">
      <span className="analysis-search-year">{item.year}</span>
      <span className="analysis-search-name">{item.name}</span>
      {item.parent && <span className="analysis-search-parent">{item.parent}</span>}
      <span className="analysis-search-kind">{item.kind}</span>
    </Link>
  );
}
