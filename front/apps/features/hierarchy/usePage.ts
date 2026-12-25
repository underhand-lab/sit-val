import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

const PAGE_PARAM = 'page';
const PAGE_SIZE = 20;

/** 목록의 현재 쪽을 주소에 담아, 상세 화면에서 돌아와도 보던 쪽이 유지되게 한다. */
export function usePage<T>(items: T[]) {
  const location = useLocation();
  const navigate = useNavigate();
  const pageCount = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const requested = Number.parseInt(new URLSearchParams(location.search).get(PAGE_PARAM) ?? '1', 10) || 1;
  const page = Math.min(Math.max(1, requested), pageCount);

  const setPage = useCallback((next: number) => {
    const params = new URLSearchParams(location.search);
    if (next > 1) params.set(PAGE_PARAM, String(next));
    else params.delete(PAGE_PARAM);
    navigate({ search: `?${params}` }, { replace: true, state: location.state });
  }, [location.search, location.state, navigate]);

  return { page, pageCount, setPage, pageItems: items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE) };
}
