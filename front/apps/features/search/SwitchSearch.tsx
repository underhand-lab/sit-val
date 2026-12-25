import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { StatusMessage } from '../../common/components/StatusMessage';
import type { SwitchTarget } from '../hierarchy/trail';
import { useLoad } from '../hierarchy/useLoad';
import { searchItems } from './searchItems';
import { SearchPopup } from './SearchPopup';
import { SearchResultRow } from './SearchResultRow';
import { buildSwitchIndex, loadAllOfKind, loadLeaguePlayers } from './switchSources';

const LIST_LIMIT = 100;

interface Props {
  id: string;
  target: SwitchTarget;
  opener: HTMLElement;
  left: number;
  onClose: () => void;
}

/** 경로의 항목과 같은 종류를 찾아 이동한다. 검색어가 없으면 같은 상위에 속한 것만 보여준다. */
export function SwitchSearch({ id, target, opener, left, onClose }: Props) {
  const [searchTerm, setSearchTerm] = useState('');
  const query = useDeferredValue(searchTerm.trim());
  const resultsRef = useRef<HTMLDivElement>(null);
  const all = useLoad(target.kind, loadAllOfKind, { keep: true });
  // 전체 선수는 오래 걸리므로 같은 리그의 선수를 먼저 보여준다.
  const nearby = useLoad(target.kind === '선수' ? target.leagueId : undefined, loadLeaguePlayers, { keep: true });
  const sources = all.data ?? nearby.data;
  const switchIndex = useMemo(() => sources && buildSwitchIndex(sources, target), [sources, target]);
  const items = useMemo(() => {
    if (!switchIndex) return [];
    const { index, siblings, siblingItems } = switchIndex;
    return query ? searchItems(index, query, (item) => siblings.has(item.id)) : siblingItems.slice(0, LIST_LIMIT);
  }, [query, switchIndex]);
  const isIncomplete = !sources || (Boolean(query) && !all.data);
  const label = `${target.kind} 검색`;

  useEffect(() => {
    if (resultsRef.current) resultsRef.current.scrollTop = 0;
  }, [query]);

  return (
    <SearchPopup id={id} label={label} value={searchTerm} onChange={setSearchTerm} opener={opener} left={left} onClose={onClose}>
      <div className="analysis-search-results" ref={resultsRef}>
        {items.map((item) => <SearchResultRow key={item.id} item={item} onNavigate={onClose} isCurrent={item.id === target.id} />)}
        {isIncomplete && all.error ? <StatusMessage title="목록을 불러오지 못했습니다." description={all.error} tone="error" />
          : isIncomplete ? <StatusMessage title="목록을 불러오는 중..." />
          : items.length === 0 && <StatusMessage title={query ? '검색 결과가 없습니다.' : '등록된 정보가 없습니다.'} />}
      </div>
    </SearchPopup>
  );
}
