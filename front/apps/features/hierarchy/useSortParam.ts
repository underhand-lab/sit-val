import { useLocation, useNavigate } from 'react-router-dom';
import { PAGE_PARAM } from './useListParams';

export interface SortColumn<T> {
  key: string;
  label: string;
  value: (item: T) => string | number;
}

export interface Sort {
  key: string;
  descending: boolean;
}

/** 정렬 기준을 주소에 담는다. 글자는 오름차순, 숫자는 내림차순으로 시작하고 다시 누르면 뒤집는다. */
export function useSortParam<T>(param: string, columns: SortColumn<T>[], initial?: Sort) {
  const location = useLocation();
  const navigate = useNavigate();
  const [key, direction] = (new URLSearchParams(location.search).get(param) ?? '').split('.');
  const sort = columns.some((column) => column.key === key) ? { key, descending: direction === 'desc' } : initial;

  const toggle = (column: SortColumn<T>, sample?: T) => {
    const descending = sort?.key === column.key
      ? !sort.descending
      : sample !== undefined && typeof column.value(sample) === 'number';
    const next = new URLSearchParams(location.search);
    next.set(param, `${column.key}.${descending ? 'desc' : 'asc'}`);
    next.delete(PAGE_PARAM);
    navigate({ search: `?${next}` }, { replace: true, state: location.state });
  };

  return { sort, toggle };
}

/** 값이 같은 항목은 원래 순서를 유지한다. */
export function sortItems<T>(items: T[], columns: SortColumn<T>[], sort?: Sort): T[] {
  const column = columns.find(({ key }) => key === sort?.key);
  if (!column) return items;
  const sign = sort?.descending ? -1 : 1;
  return [...items].sort((a, b) => {
    const [left, right] = [column.value(a), column.value(b)];
    return sign * (typeof left === 'number' && typeof right === 'number'
      ? left - right
      : String(left).localeCompare(String(right), 'ko'));
  });
}
