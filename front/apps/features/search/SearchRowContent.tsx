export interface SearchRowData {
  year?: number;
  /** 리그 이름. 같은 해에도 여러 리그가 있어 연도와 함께 보여준다. */
  league?: string;
  name: string;
  /** 소속 */
  parent?: string;
}

/** 모든 검색 목록이 함께 쓰는 결과 한 줄의 내용 */
export function SearchRowContent({ year, league, name, parent }: SearchRowData) {
  return (<>
    {year !== undefined && <span className="analysis-search-year">{[year, league].filter(Boolean).join(' ')}</span>}
    <span className="analysis-search-name">{name}</span>
    {parent && <span className="analysis-search-parent">{parent}</span>}
  </>);
}
