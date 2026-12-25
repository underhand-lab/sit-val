import type { Sort, SortColumn } from './useSortParam';

interface SortableHeadProps<T> {
  columns: SortColumn<T>[];
  sort?: Sort;
  onToggle: (column: SortColumn<T>) => void;
}

export function SortableHead<T>({ columns, sort, onToggle }: SortableHeadProps<T>) {
  return (
    <thead><tr>{columns.map((column) => {
      const active = sort?.key === column.key ? sort : undefined;
      return (
        <th key={column.key} scope="col" className="sortable-label" aria-sort={active && (active.descending ? 'descending' : 'ascending')}>
          <button type="button" onClick={() => onToggle(column)}>
            {column.label}
            {active && <span aria-hidden="true">{active.descending ? '▼' : '▲'}</span>}
          </button>
        </th>
      );
    })}</tr></thead>
  );
}
