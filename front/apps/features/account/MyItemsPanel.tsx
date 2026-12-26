import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Div, InputCheckbox } from '@shared/bridges/UIBridge';
import { StatusMessage } from '../../common/components/StatusMessage';
import { db } from '../../services/db';
import { MY_ITEMS_PAGE_SIZE, type MyItem, type MyItemKind } from '../../services/db/myItemsRepository';
import { Pagination } from '../hierarchy/Pagination';
import { useLoad } from '../hierarchy/useLoad';
import { MyItemActions } from './MyItemActions';
import { MyItemVisibility } from './MyItemVisibility';
import { MyLineupSheet } from './MyLineupSheet';
import { MyPlayerSheet } from './MyPlayerSheet';

const KINDS: Record<MyItemKind, { label: string; subject: string }> = {
  league: { label: '리그', subject: '리그가' },
  team: { label: '팀', subject: '팀이' },
  player: { label: '선수', subject: '선수가' },
  lineup: { label: '라인업', subject: '라인업이' },
};

const loadUsage = () => db.getMyUsage();
const loadItems = (key: string) => {
  const [kind, page] = key.split('|');
  return db.getMyItems(kind as MyItemKind, Number(page));
};

export function MyItemsPanel({ kind }: { kind: MyItemKind }) {
  const [page, setPage] = useState(1);
  const navigate = useNavigate();
  const [revision, setRevision] = useState(0);
  const { data, error } = useLoad(`${kind}|${page}`, loadItems, { revision });
  const { label, subject } = KINDS[kind];
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const items = data?.items ?? [];
  const selectedIds = items.filter(({ id }) => selected.has(id)).map(({ id }) => id);
  const { data: usage } = useLoad('usage', loadUsage, { revision });
  const { used, limit } = usage?.[kind] ?? {};
  const toggle = (id: string) => setSelected((previous) => {
    const next = new Set(previous);
    if (!next.delete(id)) next.add(id);
    return next;
  });
  const refresh = () => {
    setSelected(new Set());
    setPage(1);
    setRevision((previous) => previous + 1);
  };

  const heading = <strong style={{ fontSize: '15px' }}>내 {label}{limit ? ` ${used}/${limit}` : ''}</strong>;
  const createButton = <Button onClick={() => navigate(`/${kind}`)} style={{ margin: 0 }}>새 {label}</Button>;

  return (
    <Div style={{ display: 'grid', gap: '10px' }}>
      {kind === 'player' ? <MyPlayerSheet heading={heading} createButton={createButton} onSaved={refresh} />
        : kind === 'lineup' ? <MyLineupSheet heading={heading} createButton={createButton} onSaved={refresh} />
        : (
          <Div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
            {heading}
            {createButton}
          </Div>
        )}
      {error ? <StatusMessage title={`${label} 목록을 불러오지 못했습니다.`} description={error} tone="error" />
        : !data ? <StatusMessage title="불러오는 중..." isDelayed />
        : data.total === 0 ? <StatusMessage title={`아직 만든 ${subject} 없습니다.`} />
        : <>
          <MyItemActions kind={kind} selectedIds={selectedIds} isAllSelected={selectedIds.length === items.length}
            onSelectAll={(isSelected) => setSelected(new Set(isSelected ? items.map(({ id }) => id) : []))} onDone={refresh} />
          {items.map((item) => (
            <Div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <InputCheckbox aria-label={`${item.name} 선택`} checked={selected.has(item.id)} onChange={() => toggle(item.id)} />
              <MyItemLink kind={kind} item={item} />
              {(kind === 'player' || kind === 'team') && (
                <MyItemVisibility kind={kind} item={item} onChanged={() => setRevision((previous) => previous + 1)} />
              )}
            </Div>
          ))}
          <Pagination page={page} pageCount={Math.ceil(data.total / MY_ITEMS_PAGE_SIZE)} onChange={setPage} />
        </>}
    </Div>
  );
}

function MyItemLink({ kind, item }: { kind: MyItemKind; item: MyItem }) {
  return (
    <Link to={`/${kind}?id=${encodeURIComponent(item.id)}`} style={{
      flex: 1, minWidth: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', padding: '12px 14px',
      borderRadius: '8px', border: '1px solid var(--panel-surface)', backgroundColor: 'var(--panel-background)',
      textDecoration: 'none', color: 'inherit',
    }}>
      <span>{item.name}</span>
      <span style={{ opacity: 0.6, fontSize: '12px', whiteSpace: 'nowrap' }}>{[item.isPrivate && kind !== 'player' && kind !== 'team' && '비공개', item.year, item.leagueName].filter(Boolean).join(' ')}</span>
    </Link>
  );
}
