import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { StatusMessage } from '../../common/components/StatusMessage';
import { moveByKey } from './moveByKey';
import { buildSearchIndex, KINDS, searchItems, suggestItems, type SearchItem } from './searchItems';
import { SearchField } from './SearchField';
import { SearchResultRow } from './SearchResultRow';
import { useSearchSources } from './useSearchSources';

interface Props {
  /** 결과를 골라 이동할 때 */
  onNavigate: () => void;
  onClose: () => void;
}

export function UnifiedSearch({ onNavigate, onClose }: Props) {
  const [searchTerm, setSearchTerm] = useState('');
  const [kind, setKind] = useState<SearchItem['kind'] | null>(null);
  const query = useDeferredValue(searchTerm.trim());
  const resultsRef = useRef<HTMLDivElement>(null);
  const { sources, isLoading, failed } = useSearchSources();
  const index = useMemo(() => buildSearchIndex(sources), [sources]);
  const groups = useMemo(() => {
    const entries = kind ? index.filter(({ item }) => item.kind === kind) : index;
    if (query || kind) return [{ label: '검색 결과', items: searchItems(entries, query) }];
    const { recent, leagues } = suggestItems(index);
    return [{ label: '최근 편집', items: recent }, { label: '리그', items: leagues }];
  }, [index, kind, query]);
  const visibleGroups = groups.filter(({ items }) => items.length > 0);

  useEffect(() => {
    if (resultsRef.current) resultsRef.current.scrollTop = 0;
  }, [kind, query]);

  return (
    <div onKeyDown={moveByKey}>
      <SearchField label="리그, 팀, 선수, 라인업 검색" value={searchTerm} onChange={setSearchTerm} onClose={onClose} />
      <section className="analysis-search-panel" aria-label="검색 목록">
        <div role="group" aria-label="검색할 종류" className="analysis-search-kinds">
          {[null, ...KINDS].map((option) => (
            <button key={option ?? '전체'} type="button" aria-pressed={kind === option} onClick={() => setKind(option)}>{option ?? '전체'}</button>
          ))}
        </div>
        <div className="analysis-search-results" ref={resultsRef}>
          {failed.length > 0 && <StatusMessage title={`${failed.join(', ')} 목록을 불러오지 못했습니다.`} tone="error" />}
          {visibleGroups.map(({ label, items }) => (
            <div key={label}>
              {visibleGroups.length > 1 && <div className="analysis-search-label">{label}</div>}
              {items.map((item) => <SearchResultRow key={item.to} item={item} onNavigate={onNavigate} showKind={!kind} />)}
            </div>
          ))}
          {visibleGroups.length === 0 && (isLoading ? <StatusMessage title="목록을 불러오는 중..." />
            : failed.length === 0 && <StatusMessage title={query ? '검색 결과가 없습니다.' : '등록된 정보가 없습니다.'} />)}
        </div>
      </section>
    </div>
  );
}
