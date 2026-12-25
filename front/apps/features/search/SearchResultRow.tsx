import { Link } from 'react-router-dom';
import { SearchRowContent } from './SearchRowContent';
import type { SearchItem } from './searchItems';

interface Props {
  item: SearchItem;
  onNavigate: () => void;
  showKind?: boolean;
  isCurrent?: boolean;
}

export function SearchResultRow({ item, onNavigate, showKind = false, isCurrent = false }: Props) {
  return (
    <Link to={item.to} onClick={onNavigate} aria-current={isCurrent ? 'page' : undefined} className="analysis-search-row analysis-search-result">
      <SearchRowContent {...item} />
      {showKind && <span className="analysis-search-kind">{item.kind}</span>}
    </Link>
  );
}
