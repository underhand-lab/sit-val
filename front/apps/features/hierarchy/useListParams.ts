import { useCallback, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

export const PAGE_PARAM = 'page';
const QUERY_PARAM = 'q';
const MIN_PA_PARAM = 'minPa';

/** 목록의 검색어, 타석 조건, 쪽을 주소에 담아, 상세 화면에서 돌아와도 보던 자리가 유지되게 한다. */
export function useListParams() {
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const [query, setQueryText] = useState(params.get(QUERY_PARAM) ?? '');
  const page = Math.max(1, Number.parseInt(params.get(PAGE_PARAM) ?? '1', 10) || 1);

  const update = useCallback((nextQuery: string, nextPage: number) => {
    const next = new URLSearchParams(location.search);
    if (nextQuery.trim()) next.set(QUERY_PARAM, nextQuery.trim());
    else next.delete(QUERY_PARAM);
    if (nextPage > 1) next.set(PAGE_PARAM, String(nextPage));
    else next.delete(PAGE_PARAM);
    navigate({ search: `?${next}` }, { replace: true, state: location.state });
  }, [location.search, location.state, navigate]);

  const setQuery = (value: string) => {
    setQueryText(value);
    update(value, 1);
  };

  const setMinPaPercent = (value: number) => {
    const next = new URLSearchParams(location.search);
    if (value) next.set(MIN_PA_PARAM, String(value));
    else next.delete(MIN_PA_PARAM);
    next.delete(PAGE_PARAM);
    navigate({ search: `?${next}` }, { replace: true, state: location.state });
  };

  return { query, page, minPaPercent: Number(params.get(MIN_PA_PARAM)) || 0, setMinPaPercent, setQuery, setPage: (value: number) => update(query, value) };
}
