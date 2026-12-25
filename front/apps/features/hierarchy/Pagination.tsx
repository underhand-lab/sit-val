import { Button } from '@shared/bridges/UIBridge';

interface PaginationProps {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
}

export function Pagination({ page, pageCount, onChange }: PaginationProps) {
  if (pageCount <= 1) return null;
  return (
    <nav aria-label="쪽 이동" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginTop: '16px' }}>
      <Button disabled={page === 1} onClick={() => onChange(page - 1)} style={{ margin: 0 }}>이전</Button>
      <span aria-live="polite">{page} / {pageCount}</span>
      <Button disabled={page === pageCount} onClick={() => onChange(page + 1)} style={{ margin: 0 }}>다음</Button>
    </nav>
  );
}
